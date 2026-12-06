package com.wehotel.ledger.iam.feishu;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.iam.auth.TokenService;
import com.wehotel.ledger.iam.entity.Account;
import com.wehotel.ledger.iam.entity.AccountExternalIdentity;
import com.wehotel.ledger.iam.entity.AccountRole;
import com.wehotel.ledger.iam.entity.OAuthState;
import com.wehotel.ledger.iam.entity.Role;
import com.wehotel.ledger.iam.repository.AccountExternalIdentityRepository;
import com.wehotel.ledger.iam.repository.AccountRepository;
import com.wehotel.ledger.iam.repository.AccountRoleRepository;
import com.wehotel.ledger.iam.repository.OAuthStateRepository;
import com.wehotel.ledger.iam.repository.RoleRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * 飞书登录编排（HOTE-14 §3/§4）：authorize 落 state；callback 原子消费 state → 换 token → 取用户信息 →
 * union_id 绑定/首登建号 → 准入校验 → 签 JWT → 审计。凭证不出后端，飞书仅做认证，授权沿用既有 RBAC。
 */
@Service
public class FeishuLoginService {

    static final String DEFAULT_ROLE_CODE = "feishu_default";
    private static final int STATE_TTL_SECONDS = 300;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final FeishuConfigStore configStore;
    private final FeishuClient feishuClient;
    private final OAuthStateRepository stateRepository;
    private final AccountExternalIdentityRepository identityRepository;
    private final AccountRepository accountRepository;
    private final AccountRoleRepository accountRoleRepository;
    private final RoleRepository roleRepository;
    private final TokenService tokenService;
    private final AuditRecorder auditRecorder;
    private final TransactionTemplate transactionTemplate;

    public FeishuLoginService(FeishuConfigStore configStore,
                              FeishuClient feishuClient,
                              OAuthStateRepository stateRepository,
                              AccountExternalIdentityRepository identityRepository,
                              AccountRepository accountRepository,
                              AccountRoleRepository accountRoleRepository,
                              RoleRepository roleRepository,
                              TokenService tokenService,
                              AuditRecorder auditRecorder,
                              TransactionTemplate transactionTemplate) {
        this.configStore = configStore;
        this.feishuClient = feishuClient;
        this.stateRepository = stateRepository;
        this.identityRepository = identityRepository;
        this.accountRepository = accountRepository;
        this.accountRoleRepository = accountRoleRepository;
        this.roleRepository = roleRepository;
        this.tokenService = tokenService;
        this.auditRecorder = auditRecorder;
        this.transactionTemplate = transactionTemplate;
    }

    public record AuthorizeResult(String state, String authorizeUrl) {
    }

    public record CallbackResult(String accessToken, String tokenType, long expiresIn,
                                 String accountId, String name, List<String> roles,
                                 boolean newAccount, String redirectUrl) {
    }

    /**
     * 生成 state 落库并返回飞书授权页 URL。配置缺失/解密失败 → 50301。
     * redirect_url 仅接受本站相对路径（以 / 开头且非 //），否则 40001（D5 防开放跳转）。
     */
    public AuthorizeResult authorize(String redirectUrl) {
        FeishuConfigStore.FeishuConfig config = loadConfig(null);
        String safeRedirect = normalizeRedirect(redirectUrl);

        LocalDateTime now = LocalDateTime.now();
        String state = randomState();
        transactionTemplate.executeWithoutResult(status -> {
            stateRepository.deleteExpired(now);
            OAuthState entity = new OAuthState();
            entity.setState(state);
            entity.setRedirectUrl(safeRedirect);
            entity.setExpiresAt(now.plusSeconds(STATE_TTL_SECONDS));
            entity.setConsumed(false);
            entity.setCreatedAt(now);
            stateRepository.save(entity);
        });

        String url = "https://accounts.feishu.cn/open-apis/authen/v1/authorize"
                + "?client_id=" + urlEncode(config.appId())
                + "&redirect_uri=" + urlEncode(config.redirectUri())
                + "&response_type=code"
                + "&state=" + urlEncode(state);
        return new AuthorizeResult(state, url);
    }

    /**
     * 回调主流程：先读回跳地址 → 原子消费 state → 换 token → 取 union_id → 绑定/建号 → 准入 → 签 token → 审计。
     * state 消费须在事务内执行（@Modifying UPDATE 要求事务），失败立即 40107；后续业务各自在事务内完成。
     */
    public CallbackResult callback(String code, String state, String ip) {
        // 本请求加载一次配置：换 token 与授权 URL 使用同一版本，避免轮换中途 app_id/secret 不一致。
        FeishuConfigStore.FeishuConfig config = loadConfig(ip);
        if (code == null || code.isBlank() || state == null || state.isBlank()) {
            throw new BizException(ErrorCode.PARAM_INVALID);
        }

        // 回跳地址在消费前读取（consumed 不影响 redirect_url 值）
        String redirectUrl = stateRepository.findRedirectUrlByState(state);
        Integer consumed = transactionTemplate.execute(status -> stateRepository.consume(state, LocalDateTime.now()));
        if (consumed == null || consumed != 1) {
            auditFailure("state_invalid", ip, null);
            throw new BizException(ErrorCode.OAUTH_STATE_INVALID);
        }

        String userAccessToken = feishuClient.exchangeCode(code, config);
        FeishuClient.FeishuUserInfo userInfo;
        try {
            userInfo = feishuClient.getUserInfo(userAccessToken);
        } catch (BizException e) {
            auditFailure("user_info_failed", ip, null);
            throw e;
        }

        ResolvedAccount resolved = resolveOrCreateAccount(userInfo.unionId(), userInfo.name());
        Account account = resolved.account();
        assertAdmissible(account, ip);

        String token = tokenService.issueAccessToken(account);
        account.setLastLoginAt(LocalDateTime.now());
        accountRepository.save(account);
        List<String> roles = roleRepository.findByAccountId(account.getId()).stream().map(Role::getCode).toList();
        auditRecorder.record(new AuditEntry("LOGIN", "ACCOUNT", String.valueOf(account.getId()),
                null, "SUCCESS", null, Map.of(
                        "channel", "FEISHU",
                        "domain", account.getDomain(),
                        "ip", ip == null ? "" : ip)));
        return new CallbackResult(token, "Bearer", tokenService.accessTokenTtlSeconds(),
                String.valueOf(account.getId()), account.getName(), roles,
                resolved.isNew(), redirectUrl == null ? "/dashboard" : redirectUrl);
    }

    private record ResolvedAccount(Account account, boolean isNew) {
    }

    /** 命中绑定则直接返回；否则事务内首登建号（并发唯一键冲突兜底：重读绑定继续登录）。 */
    private ResolvedAccount resolveOrCreateAccount(String unionId, String name) {
        Optional<AccountExternalIdentity> bound = identityRepository.findByProviderAndExternalId(
                AccountExternalIdentity.PROVIDER_FEISHU, unionId);
        if (bound.isPresent()) {
            Account existing = accountRepository.findById(bound.get().getAccountId())
                    .orElseThrow(() -> new BizException(ErrorCode.ACCESS_DENIED));
            return new ResolvedAccount(existing, false);
        }
        try {
            return new ResolvedAccount(transactionTemplate.execute(status -> createAccount(unionId, name)), true);
        } catch (DataIntegrityViolationException e) {
            // 并发首登：另一请求已建号并绑定（事务已回滚，无孤儿记录），重读绑定继续登录。
            Account concurrent = identityRepository.findByProviderAndExternalId(
                            AccountExternalIdentity.PROVIDER_FEISHU, unionId)
                    .flatMap(identity -> accountRepository.findById(identity.getAccountId()))
                    .orElseThrow(() -> new BizException(ErrorCode.ACCESS_DENIED));
            return new ResolvedAccount(concurrent, false);
        }
    }

    protected Account createAccount(String unionId, String name) {
        LocalDateTime now = LocalDateTime.now();
        Account account = new Account();
        account.setAccount(deriveAccountName(unionId));
        account.setName(name == null || name.isBlank() ? "飞书用户" : name);
        account.setDomain(Account.DOMAIN_INTERNAL);
        account.setSource("FEISHU");
        account.setStatus(Account.STATUS_ACTIVE);
        account.setMfaRequired(false);
        account.setCreatedAt(now);
        account.setUpdatedAt(now);
        account = accountRepository.save(account);

        Role defaultRole = roleRepository.findByCode(DEFAULT_ROLE_CODE)
                .orElseThrow(() -> new BizException(ErrorCode.ACCESS_DENIED));
        AccountRole link = new AccountRole();
        link.setAccountId(account.getId());
        link.setRoleId(defaultRole.getId());
        link.setCreatedAt(now);
        accountRoleRepository.save(link);

        AccountExternalIdentity identity = new AccountExternalIdentity();
        identity.setAccountId(account.getId());
        identity.setProvider(AccountExternalIdentity.PROVIDER_FEISHU);
        identity.setExternalId(unionId);
        identity.setBoundAt(now);
        identityRepository.saveAndFlush(identity); //  flush 触发唯一键冲突，进入并发兜底
        return account;
    }

    /** 准入第二层：冻结/过期 → 40103；无任何角色 → 40307。飞书可用范围由飞书后台控制（第一层）。 */
    private void assertAdmissible(Account account, String ip) {
        boolean expired = account.getAccountExpireAt() != null
                && account.getAccountExpireAt().isBefore(LocalDateTime.now());
        if (Account.STATUS_FROZEN.equals(account.getStatus()) || expired) {
            auditFailure(expired ? "account_expired" : "account_frozen", ip, account.getId());
            throw new BizException(ErrorCode.ACCOUNT_FROZEN);
        }
        if (accountRoleRepository.findByAccountId(account.getId()).isEmpty()) {
            auditFailure("access_denied_no_role", ip, account.getId());
            throw new BizException(ErrorCode.ACCESS_DENIED);
        }
    }

    /** 每请求读一次库；无启用行或密文解密失败 → 50301（本地账号+MFA 不受影响，AC-10）。 */
    private FeishuConfigStore.FeishuConfig loadConfig(String ip) {
        try {
            return configStore.findActive().orElseThrow(() -> new BizException(ErrorCode.SSO_UNAVAILABLE));
        } catch (IllegalStateException e) {
            // codec 解密失败（密文篡改或 AES 密钥不匹配）：记审计，不露堆栈/密文。
            auditRecorder.record(new AuditEntry("LOGIN", "FEISHU_CONFIG", "-", null, "FAILED", null,
                    Map.of("channel", "FEISHU", "reason", "config_decrypt_failed",
                            "ip", ip == null ? "" : ip)));
            throw new BizException(ErrorCode.SSO_UNAVAILABLE);
        }
    }

    /** 相对路径白名单：以 / 开头且非 //（防开放跳转），空值回退首页。 */
    private String normalizeRedirect(String redirectUrl) {
        if (redirectUrl == null || redirectUrl.isBlank()) {
            return "/dashboard";
        }
        if (!redirectUrl.startsWith("/") || redirectUrl.startsWith("//")) {
            throw new BizException(ErrorCode.PARAM_INVALID);
        }
        return redirectUrl;
    }

    private void auditFailure(String reason, String ip, Long accountId) {
        auditRecorder.record(new AuditEntry("LOGIN", "ACCOUNT",
                accountId == null ? "-" : String.valueOf(accountId), null, "FAILED", null,
                Map.of("channel", "FEISHU", "reason", reason, "ip", ip == null ? "" : ip)));
    }

    private static String randomState() {
        byte[] bytes = new byte[16]; // 128bit
        RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    private static String deriveAccountName(String unionId) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(unionId.getBytes(StandardCharsets.UTF_8));
            return "fs_" + HexFormat.of().formatHex(digest).substring(0, 32);
        } catch (Exception e) {
            throw new BizException(ErrorCode.SYSTEM_ERROR);
        }
    }

    private static String urlEncode(String value) {
        return java.net.URLEncoder.encode(value == null ? "" : value, StandardCharsets.UTF_8);
    }
}
