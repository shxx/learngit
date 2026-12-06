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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * HOTE-14 服务端分支单测：state/code 重放、冻结、无角色、并发首登、开放跳转、降级。
 * 方案B：mock FeishuConfigStore 替代原 FeishuProperties，覆盖 N1（无启用行）与 N3（解密失败）。
 */
@ExtendWith(MockitoExtension.class)
class FeishuLoginServiceTest {

    @Mock
    private FeishuConfigStore configStore;
    @Mock
    private FeishuClient feishuClient;
    @Mock
    private OAuthStateRepository stateRepository;
    @Mock
    private AccountExternalIdentityRepository identityRepository;
    @Mock
    private AccountRepository accountRepository;
    @Mock
    private AccountRoleRepository accountRoleRepository;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private TokenService tokenService;
    @Mock
    private AuditRecorder auditRecorder;

    private FeishuLoginService service;
    private static final FeishuConfigStore.FeishuConfig CONFIG = new FeishuConfigStore.FeishuConfig(
            1L, "test-client-id", "placeholder-secret", "https://example.com/login/feishu/callback");

    @BeforeEach
    void setUp() {
        TransactionTemplate template = new TransactionTemplate(synchronousTransactionManager());
        service = new FeishuLoginService(configStore, feishuClient, stateRepository, identityRepository,
                accountRepository, accountRoleRepository, roleRepository, tokenService, auditRecorder, template);
        lenient().when(configStore.findActive()).thenReturn(Optional.of(CONFIG));
    }

    /** 同步事务管理器：直接执行回调，不开启真实事务（单测关注编排而非 DB 事务边界）。 */
    private PlatformTransactionManager synchronousTransactionManager() {
        PlatformTransactionManager tm = mock(PlatformTransactionManager.class);
        lenient().when(tm.getTransaction(any(TransactionDefinition.class))).thenReturn(mock(TransactionStatus.class));
        lenient().doAnswer(invocation -> null).when(tm).commit(any(TransactionStatus.class));
        lenient().doAnswer(invocation -> null).when(tm).rollback(any(TransactionStatus.class));
        return tm;
    }

    private static Account account(long id, String source, String status) {
        Account a = new Account();
        a.setId(id);
        a.setAccount("fs_test");
        a.setName("张三");
        a.setDomain(Account.DOMAIN_INTERNAL);
        a.setSource(source);
        a.setStatus(status);
        a.setMfaRequired(false);
        a.setCreatedAt(LocalDateTime.now());
        a.setUpdatedAt(LocalDateTime.now());
        return a;
    }

    // ---- 配置降级（N1/N2/N3） ----

    @Test
    void noActiveConfigReturns50301AndDoesNotTouchState() {
        when(configStore.findActive()).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.authorize("/dashboard"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.SSO_UNAVAILABLE);
        assertThatThrownBy(() -> service.callback("c", "st", "ip"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.SSO_UNAVAILABLE);
        verify(stateRepository, never()).save(any());
    }

    @Test
    void decryptFailureReturns50301AndAuditsWithoutLeakingCipher() {
        when(configStore.findActive()).thenThrow(new IllegalStateException("sensitive data decryption failed"));
        assertThatThrownBy(() -> service.authorize("/dashboard"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.SSO_UNAVAILABLE);
        ArgumentCaptor<AuditEntry> captor = ArgumentCaptor.forClass(AuditEntry.class);
        verify(auditRecorder).record(captor.capture());
        assertThat(captor.getValue().actionType()).isEqualTo("LOGIN");
        assertThat(captor.getValue().bizType()).isEqualTo("FEISHU_CONFIG");
        assertThat(captor.getValue().result()).isEqualTo("FAILED");
        assertThat(captor.getValue().detail().toString()).contains("config_decrypt_failed")
                .doesNotContain("secret", "enc:" + "v1:");
    }

    // ---- authorize ----

    @Test
    void openRedirectIsRejectedWith40001() {
        assertThatThrownBy(() -> service.authorize("https://evil.com/steal"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.PARAM_INVALID);
        assertThatThrownBy(() -> service.authorize("//evil.com"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.PARAM_INVALID);
    }

    @Test
    void authorizeGeneratesStateAndFeishuUrl() {
        FeishuLoginService.AuthorizeResult result = service.authorize("/dashboard");
        assertThat(result.state()).matches("[0-9a-f]{32}");
        assertThat(result.authorizeUrl())
                .contains("accounts.feishu.cn/open-apis/authen/v1/authorize")
                .contains("client_id=test-client-id")
                .contains("state=" + result.state());
        ArgumentCaptor<OAuthState> captor = ArgumentCaptor.forClass(OAuthState.class);
        verify(stateRepository).save(captor.capture());
        assertThat(captor.getValue().getRedirectUrl()).isEqualTo("/dashboard");
        assertThat(captor.getValue().isConsumed()).isFalse();
    }

    // ---- callback: state / code ----

    @Test
    void stateReplayOrMissingIsRejectedWith40107() {
        when(stateRepository.findRedirectUrlByState("st")).thenReturn("/dashboard");
        when(stateRepository.consume(eq("st"), any(LocalDateTime.class))).thenReturn(0);
        assertThatThrownBy(() -> service.callback("code", "st", "1.2.3.4"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.OAUTH_STATE_INVALID);
        verify(feishuClient, never()).exchangeCode(anyString(), any());
    }

    @Test
    void missingCodeOrStateIs40001() {
        assertThatThrownBy(() -> service.callback(null, "st", "ip"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.PARAM_INVALID);
    }

    @Test
    void codeExchangeFailurePropagates40108() {
        when(stateRepository.findRedirectUrlByState("st")).thenReturn("/dashboard");
        when(stateRepository.consume(anyString(), any(LocalDateTime.class))).thenReturn(1);
        when(feishuClient.exchangeCode(eq("bad"), any())).thenThrow(new BizException(ErrorCode.OAUTH_CODE_INVALID));
        assertThatThrownBy(() -> service.callback("bad", "st", "ip"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.OAUTH_CODE_INVALID);
    }

    @Test
    void upstreamTimeoutPropagates50301() {
        when(stateRepository.findRedirectUrlByState("st")).thenReturn("/dashboard");
        when(stateRepository.consume(anyString(), any(LocalDateTime.class))).thenReturn(1);
        when(feishuClient.exchangeCode(eq("c"), any())).thenThrow(new BizException(ErrorCode.SSO_UNAVAILABLE));
        assertThatThrownBy(() -> service.callback("c", "st", "ip"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.SSO_UNAVAILABLE);
    }

    // ---- callback: 准入 ----

    @Test
    void frozenAccountIsRejectedWith40103() {
        mockStateAndUserInfo("union-1", "张三");
        Account frozen = account(1L, "FEISHU", Account.STATUS_FROZEN);
        when(identityRepository.findByProviderAndExternalId("FEISHU", "union-1"))
                .thenReturn(Optional.of(identity(1L)));
        when(accountRepository.findById(1L)).thenReturn(Optional.of(frozen));

        assertThatThrownBy(() -> service.callback("c", "st", "ip"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.ACCOUNT_FROZEN);
        verify(tokenService, never()).issueAccessToken(any());
    }

    @Test
    void noRoleIsRejectedWith40307() {
        mockStateAndUserInfo("union-2", "张三");
        Account a = account(2L, "FEISHU", Account.STATUS_ACTIVE);
        when(identityRepository.findByProviderAndExternalId("FEISHU", "union-2"))
                .thenReturn(Optional.of(identity(2L)));
        when(accountRepository.findById(2L)).thenReturn(Optional.of(a));
        when(accountRoleRepository.findByAccountId(2L)).thenReturn(List.of());

        assertThatThrownBy(() -> service.callback("c", "st", "ip"))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.ACCESS_DENIED);
    }

    // ---- callback: 首登 / 再登 / 并发 ----

    @Test
    void reLoginIssuesTokenWithoutCreatingAccount() {
        mockStateAndUserInfo("union-3", "张三");
        Account a = account(3L, "FEISHU", Account.STATUS_ACTIVE);
        Role role = new Role();
        role.setId(7L);
        role.setCode("feishu_default");
        when(identityRepository.findByProviderAndExternalId("FEISHU", "union-3"))
                .thenReturn(Optional.of(identity(3L)));
        when(accountRepository.findById(3L)).thenReturn(Optional.of(a));
        when(accountRoleRepository.findByAccountId(3L)).thenReturn(List.of(accountRole(3L, 7L)));
        when(roleRepository.findByAccountId(3L)).thenReturn(List.of(role));
        when(tokenService.issueAccessToken(a)).thenReturn("jwt");
        when(tokenService.accessTokenTtlSeconds()).thenReturn(1800L);

        FeishuLoginService.CallbackResult result = service.callback("c", "st", "ip");
        assertThat(result.accessToken()).isEqualTo("jwt");
        assertThat(result.newAccount()).isFalse();
        assertThat(result.redirectUrl()).isEqualTo("/dashboard");
        assertThat(result.roles()).containsExactly("feishu_default");
        verify(configStore).findActive();
        verify(accountRepository).save(a);
        verify(identityRepository, never()).saveAndFlush(any());
        verify(accountRoleRepository, never()).save(any());
    }

    @Test
    void firstLoginCreatesAccountWithDefaultRoleAndBinding() {
        mockStateAndUserInfo("union-4", "张三");
        when(identityRepository.findByProviderAndExternalId("FEISHU", "union-4")).thenReturn(Optional.empty());
        Role defaultRole = new Role();
        defaultRole.setId(7L);
        defaultRole.setCode("feishu_default");
        when(roleRepository.findByCode("feishu_default")).thenReturn(Optional.of(defaultRole));
        when(accountRepository.save(any(Account.class))).thenAnswer(inv -> {
            Account a = inv.getArgument(0);
            a.setId(4L);
            return a;
        });
        when(accountRoleRepository.findByAccountId(4L)).thenReturn(List.of(accountRole(4L, 7L)));
        when(roleRepository.findByAccountId(4L)).thenReturn(List.of(defaultRole));
        when(tokenService.issueAccessToken(any(Account.class))).thenReturn("jwt");

        FeishuLoginService.CallbackResult result = service.callback("c", "st", "ip");
        assertThat(result.newAccount()).isTrue();
        verify(accountRoleRepository).save(any(AccountRole.class));
        verify(identityRepository).saveAndFlush(any(AccountExternalIdentity.class));
    }

    @Test
    void concurrentFirstLoginFallsBackToExistingBinding() {
        mockStateAndUserInfo("union-5", "张三");
        when(identityRepository.findByProviderAndExternalId("FEISHU", "union-5"))
                .thenReturn(Optional.empty(), Optional.of(identity(5L)));
        Role defaultRole = new Role();
        defaultRole.setId(7L);
        defaultRole.setCode("feishu_default");
        when(roleRepository.findByCode("feishu_default")).thenReturn(Optional.of(defaultRole));
        when(accountRepository.save(any(Account.class))).thenAnswer(inv -> {
            Account a = inv.getArgument(0);
            a.setId(5L);
            return a;
        });
        when(identityRepository.saveAndFlush(any(AccountExternalIdentity.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate key"));
        Account existing = account(5L, "FEISHU", Account.STATUS_ACTIVE);
        when(accountRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(accountRoleRepository.findByAccountId(5L)).thenReturn(List.of(accountRole(5L, 7L)));
        when(roleRepository.findByAccountId(5L)).thenReturn(List.of(defaultRole));
        when(tokenService.issueAccessToken(existing)).thenReturn("jwt");

        FeishuLoginService.CallbackResult result = service.callback("c", "st", "ip");
        assertThat(result.newAccount()).isFalse();
        assertThat(result.accountId()).isEqualTo("5");
    }

    // ---- helpers ----

    private void mockStateAndUserInfo(String unionId, String name) {
        when(stateRepository.findRedirectUrlByState("st")).thenReturn("/dashboard");
        when(stateRepository.consume(anyString(), any(LocalDateTime.class))).thenReturn(1);
        when(feishuClient.exchangeCode(eq("c"), any())).thenReturn("uat");
        when(feishuClient.getUserInfo("uat")).thenReturn(new FeishuClient.FeishuUserInfo(unionId, name));
        lenient().when(tokenService.accessTokenTtlSeconds()).thenReturn(1800L);
    }

    private static AccountExternalIdentity identity(long accountId) {
        AccountExternalIdentity i = new AccountExternalIdentity();
        i.setAccountId(accountId);
        i.setProvider("FEISHU");
        i.setExternalId("union");
        i.setBoundAt(LocalDateTime.now());
        return i;
    }

    private static AccountRole accountRole(long accountId, long roleId) {
        AccountRole link = new AccountRole();
        link.setAccountId(accountId);
        link.setRoleId(roleId);
        link.setCreatedAt(LocalDateTime.now());
        return link;
    }
}
