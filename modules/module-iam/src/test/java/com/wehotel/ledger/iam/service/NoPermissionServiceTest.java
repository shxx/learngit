package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.security.DataScopeView;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.iam.config.NoPermissionProperties;
import com.wehotel.ledger.iam.config.SecurityProperties;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** 提示编码、限频、无权限事件日志单测。 */
class NoPermissionServiceTest {

    private static final String BASE64_SECRET = "bGVkZ2VyLWRldi1qd3Qtc2VjcmV0LTMyYnl0ZXMta2V5ISE=";

    private NoPermissionService service(NoPermissionProperties props, AuditRecorder recorder) {
        @SuppressWarnings("unchecked")
        ObjectProvider<AuditRecorder> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(recorder);
        return new NoPermissionService(props,
                new SecurityProperties(BASE64_SECRET, 1800L, 300L), provider);
    }

    private NoPermissionProperties props(long interval) {
        return new NoPermissionProperties(interval, BASE64_SECRET,
                new NoPermissionProperties.Contact("admin@example.com", null, null, "IT 支持"));
    }

    @Test
    void ticketCodeFormatAndSessionStability() {
        NoPermissionService svc = service(props(30), null);
        Instant login = Instant.parse("2026-12-09T03:48:02Z"); // 上海 11:48:02
        String first = svc.ticketCode("jti-1", login);
        String second = svc.ticketCode("jti-1", login);

        assertThat(first).matches("NP-\\d{8}-[0-9A-F]{4}");
        assertThat(first).startsWith("NP-20261209-");
        assertThat(second).isEqualTo(first);
        // 不同会话编码不同
        assertThat(svc.ticketCode("jti-2", login)).isNotEqualTo(first);
    }

    @Test
    void loginTimeIsIso8601WithShanghaiOffset() {
        NoPermissionService svc = service(props(30), null);
        String formatted = svc.loginTime(Instant.parse("2026-12-09T03:48:02Z"));
        assertThat(formatted).startsWith("2026-12-09T11:48:02+08:00");
    }

    @Test
    void rateLimitAllowsFirstThenThrottlesWithinWindow() {
        NoPermissionService svc = service(props(30), null);
        assertThat(svc.checkRateLimit("session-1")).isZero();
        long remain = svc.checkRateLimit("session-1");
        assertThat(remain).isBetween(1L, 30L);
        // 不同会话互不影响
        assertThat(svc.checkRateLimit("session-2")).isZero();
    }

    @Test
    void rateLimitExpiresAfterWindow() {
        NoPermissionService svc = service(props(1), null);
        assertThat(svc.checkRateLimit("s")).isZero();
        assertThat(svc.checkRateLimit("s")).isGreaterThan(0);
        // 等待窗口过期（1.1 秒，测试可接受）
        try {
            Thread.sleep(1100);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        assertThat(svc.checkRateLimit("s")).isZero();
    }

    @Test
    void recordEmptyPermissionWritesAuditEntryWithReasonAndTicket() {
        AuditRecorder recorder = mock(AuditRecorder.class);
        NoPermissionService svc = service(props(30), recorder);
        UserContext user = new UserContext(42L, "tester", "INTERNAL", null, null,
                List.of(), java.util.Set.of(), Map.of(),
                new DataScopeView("SELF", List.of(), List.of(), "无角色"), "10.0.0.1",
                "FROZEN", "2026-12-09T11:48:02+08:00", "jti-1");

        svc.recordEmptyPermission(user, "ACCOUNT_FROZEN", "NP-20261209-8F3A");

        ArgumentCaptor<AuditEntry> captor = ArgumentCaptor.forClass(AuditEntry.class);
        verify(recorder).record(captor.capture());
        AuditEntry entry = captor.getValue();
        assertThat(entry.actionType()).isEqualTo("PERMISSION_EMPTY");
        assertThat(entry.result()).isEqualTo("EMPTY_PERMISSION");
        assertThat(entry.bizId()).isEqualTo("42");
        assertThat(entry.sourceRef()).isEqualTo("NP-20261209-8F3A");
        assertThat(entry.detail())
                .containsEntry("account", "tester")
                .containsEntry("account_status", "FROZEN")
                .containsEntry("reason_category", "ACCOUNT_FROZEN")
                .containsEntry("ticket_code", "NP-20261209-8F3A")
                .containsEntry("ip", "10.0.0.1");
    }

    @Test
    void auditFailureDoesNotPropagate() {
        AuditRecorder recorder = mock(AuditRecorder.class);
        org.mockito.Mockito.doThrow(new RuntimeException("db down")).when(recorder).record(any());
        NoPermissionService svc = service(props(30), recorder);
        UserContext user = new UserContext(1L, "u", "INTERNAL", null, null,
                List.of(), java.util.Set.of(), Map.of(),
                new DataScopeView("SELF", List.of(), List.of(), "无角色"), "127.0.0.1",
                "NORMAL", null, null);
        svc.recordEmptyPermission(user, "NO_ROLE_OR_MENU_PERMISSION", "NP-x");
        verify(recorder).record(any());
    }

    @Test
    void missingAuditBeanDoesNotFail() {
        @SuppressWarnings("unchecked")
        ObjectProvider<AuditRecorder> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(null);
        NoPermissionService svc = new NoPermissionService(props(30),
                new SecurityProperties(BASE64_SECRET, 1800L, 300L), provider);
        UserContext user = new UserContext(1L, "u", "INTERNAL", null, null,
                List.of(), java.util.Set.of(), Map.of(),
                new DataScopeView("SELF", List.of(), List.of(), "无角色"), "127.0.0.1",
                "NORMAL", null, null);
        svc.recordEmptyPermission(user, "NO_ROLE_OR_MENU_PERMISSION", "NP-x");
        verify(provider).getIfAvailable();
    }
}
