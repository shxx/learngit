package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.iam.auth.TokenService;
import com.wehotel.ledger.iam.auth.TotpVerifier;
import com.wehotel.ledger.iam.entity.Account;
import com.wehotel.ledger.iam.entity.LoginTokenTicket;
import com.wehotel.ledger.iam.entity.RevokedToken;
import com.wehotel.ledger.iam.repository.AccountRepository;
import com.wehotel.ledger.iam.repository.LoginTokenTicketRepository;
import com.wehotel.ledger.iam.repository.RevokedTokenRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Map;

/**
 * 1.1 账号密码登录 → 强制 MFA（1.8 动态码）→ 访问令牌；1.2 注销。
 * 失败审计不随异常回滚：方法本身不开启事务，票据消费为独立事务。
 */
@Service
public class LoginService {

    public record LoginResult(boolean mfaRequired, String loginToken, String accessToken,
                              String tokenType, long expiresIn) {
    }

    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final TotpVerifier totpVerifier;
    private final LoginTokenTicketRepository ticketRepository;
    private final RevokedTokenRepository revokedTokenRepository;
    private final AuditRecorder auditRecorder;

    public LoginService(AccountRepository accountRepository,
                        PasswordEncoder passwordEncoder,
                        TokenService tokenService,
                        TotpVerifier totpVerifier,
                        LoginTokenTicketRepository ticketRepository,
                        RevokedTokenRepository revokedTokenRepository,
                        AuditRecorder auditRecorder) {
        this.accountRepository = accountRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.totpVerifier = totpVerifier;
        this.ticketRepository = ticketRepository;
        this.revokedTokenRepository = revokedTokenRepository;
        this.auditRecorder = auditRecorder;
    }

    public LoginResult login(String accountName, String password, String ip) {
        Account account = accountRepository.findByAccount(accountName).orElse(null);
        if (account == null || account.getPasswordHash() == null
                || !passwordEncoder.matches(password, account.getPasswordHash())) {
            auditFailure(accountName, ip, "bad_credentials");
            throw new BizException(ErrorCode.BAD_CREDENTIALS);
        }
        assertActive(account, ip);
        if (!account.isMfaRequired()) {
            return issueAccess(account, ip);
        }
        String loginToken = tokenService.issueLoginToken(account);
        TokenService.TokenPayload payload = tokenService.parse(loginToken);
        LoginTokenTicket ticket = new LoginTokenTicket();
        ticket.setJti(payload.jti());
        ticket.setAccountId(account.getId());
        ticket.setExpiresAt(LocalDateTime.ofInstant(payload.expiresAt(), ZoneId.systemDefault()));
        ticket.setConsumed(false);
        ticket.setCreatedAt(LocalDateTime.now());
        ticketRepository.save(ticket);
        return new LoginResult(true, loginToken, null, "LOGIN", tokenService.loginTokenTtlSeconds());
    }

    public LoginResult verifyMfa(String loginToken, String code, String ip) {
        TokenService.TokenPayload payload = tokenService.parse(loginToken);
        if (!TokenService.TYPE_LOGIN.equals(payload.type())) {
            throw new BizException(ErrorCode.UNAUTHENTICATED);
        }
        Account account = accountRepository.findById(payload.accountId())
                .orElseThrow(() -> new BizException(ErrorCode.UNAUTHENTICATED));
        assertActive(account, ip);
        if (!totpVerifier.verify(account.getMfaSecret(), code, Instant.now())) {
            auditFailure(account.getAccount(), ip, "mfa_invalid");
            throw new BizException(ErrorCode.MFA_FAILED);
        }
        if (ticketRepository.consume(payload.jti()) != 1) {
            auditFailure(account.getAccount(), ip, "login_token_consumed");
            throw new BizException(ErrorCode.UNAUTHENTICATED);
        }
        return issueAccess(account, ip);
    }

    public void logout(String accessToken, String ip) {
        TokenService.TokenPayload payload = tokenService.parse(accessToken);
        if (!TokenService.TYPE_ACCESS.equals(payload.type())) {
            throw new BizException(ErrorCode.UNAUTHENTICATED);
        }
        if (!revokedTokenRepository.existsById(payload.jti())) {
            RevokedToken revoked = new RevokedToken();
            revoked.setJti(payload.jti());
            revoked.setAccountId(payload.accountId());
            revoked.setExpiresAt(LocalDateTime.ofInstant(payload.expiresAt(), ZoneId.systemDefault()));
            revoked.setCreatedAt(LocalDateTime.now());
            revokedTokenRepository.save(revoked);
        }
        auditRecorder.record(new AuditEntry("LOGOUT", "ACCOUNT", String.valueOf(payload.accountId()),
                null, "SUCCESS", null, Map.of("ip", ip == null ? "" : ip)));
    }

    private LoginResult issueAccess(Account account, String ip) {
        String token = tokenService.issueAccessToken(account);
        account.setLastLoginAt(LocalDateTime.now());
        accountRepository.save(account);
        auditRecorder.record(new AuditEntry("LOGIN", "ACCOUNT", String.valueOf(account.getId()),
                null, "SUCCESS", null, Map.of(
                        "domain", account.getDomain(),
                        "ip", ip == null ? "" : ip)));
        return new LoginResult(false, null, token, "Bearer", tokenService.accessTokenTtlSeconds());
    }

    private void assertActive(Account account, String ip) {
        boolean expired = account.getAccountExpireAt() != null
                && account.getAccountExpireAt().isBefore(LocalDateTime.now());
        if (Account.STATUS_FROZEN.equals(account.getStatus()) || expired) {
            auditFailure(account.getAccount(), ip, expired ? "account_expired" : "account_frozen");
            throw new BizException(ErrorCode.ACCOUNT_FROZEN);
        }
    }

    private void auditFailure(String accountName, String ip, String reason) {
        auditRecorder.record(new AuditEntry("LOGIN", "ACCOUNT", accountName, null, "FAILED", null,
                Map.of("reason", reason, "ip", ip == null ? "" : ip)));
    }
}
