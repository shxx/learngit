package com.wehotel.ledger.iam.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.DataScopeView;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.iam.config.NoPermissionProperties;
import com.wehotel.ledger.iam.service.LoginService;
import com.wehotel.ledger.iam.service.NoPermissionService;
import com.wehotel.ledger.iam.service.PermissionService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** GET /v1/auth/permissions 空权限扩展契约单测。 */
class AuthControllerNoPermissionTest {

    private final LoginService loginService = mock(LoginService.class);
    private final PermissionService permissionService = mock(PermissionService.class);
    private final NoPermissionService noPermissionService = mock(NoPermissionService.class);
    private final AuthController controller =
            new AuthController(loginService, permissionService, noPermissionService);

    @AfterEach
    void clearContext() {
        CurrentUserHolder.clear();
    }

    private void setUser(String status) {
        CurrentUserHolder.set(new UserContext(7L, "dream.shou", "INTERNAL", null, null,
                List.of(), Set.of(), Map.of(),
                new DataScopeView("SELF", List.of(), List.of(), "无角色"), "1.2.3.4",
                status, "2026-12-09T03:48:02Z", "jti-001"));
        when(noPermissionService.loginTime(any())).thenReturn("2026-12-09T11:48:02+08:00");
        when(noPermissionService.ticketCode(anyString(), any())).thenReturn("NP-20261209-8F3A");
        when(noPermissionService.adminContact()).thenReturn(
                new NoPermissionProperties.Contact("admin@example.com", null, null, "IT 支持"));
    }

    @Test
    void emptyRoutesReturnsAStateFieldsAndLogsEvent() {
        setUser("NORMAL");
        when(permissionService.buildRoutes(7L)).thenReturn(List.of());

        ApiResponse<Map<String, Object>> response = controller.permissions(false);
        Map<String, Object> data = response.data();

        assertThat(data).containsEntry("account_status", "NORMAL")
                .containsEntry("ticket_code", "NP-20261209-8F3A")
                .containsEntry("login_time", "2026-12-09T11:48:02+08:00");
        @SuppressWarnings("unchecked")
        Map<String, Object> contact = (Map<String, Object>) data.get("admin_contact");
        assertThat(contact).containsEntry("email", "admin@example.com");
        assertThat((List<?>) data.get("routes")).isEmpty();
        verify(noPermissionService).recordEmptyPermission(any(), org.mockito.ArgumentMatchers.eq("NO_ROLE_OR_MENU_PERMISSION"), anyString());
    }

    @Test
    void frozenAccountReturnsBStateClassification() {
        setUser("FROZEN");
        when(permissionService.buildRoutes(7L)).thenReturn(List.of());

        Map<String, Object> data = controller.permissions(false).data();
        assertThat(data).containsEntry("account_status", "FROZEN");
        verify(noPermissionService).recordEmptyPermission(any(), org.mockito.ArgumentMatchers.eq("ACCOUNT_FROZEN"), anyString());
    }

    @Test
    void disabledAndExpiredClassifications() {
        setUser("DISABLED");
        when(permissionService.buildRoutes(7L)).thenReturn(List.of());
        assertThat(controller.permissions(false).data()).containsEntry("account_status", "DISABLED");

        setUser("EXPIRED");
        assertThat(controller.permissions(false).data()).containsEntry("account_status", "EXPIRED");
    }

    @Test
    void nonEmptyRoutesKeepOriginalContractWithoutNewFields() {
        setUser("NORMAL");
        when(permissionService.buildRoutes(7L)).thenReturn(List.of(
                Map.of("path", "/dashboard", "name", "dashboard", "permission", "dashboard:view")));

        Map<String, Object> data = controller.permissions(false).data();
        assertThat((List<?>) data.get("routes")).hasSize(1);
        assertThat(data).doesNotContainKeys("account_status", "ticket_code", "login_time", "admin_contact");
        verify(noPermissionService, never()).recordEmptyPermission(any(), anyString(), anyString());
    }

    @Test
    void recheckRateLimitReturns42901WithRetryAfter() {
        setUser("NORMAL");
        when(noPermissionService.checkRateLimit("jti-001")).thenReturn(18L);

        assertThatThrownBy(() -> controller.permissions(true))
                .isInstanceOf(BizException.class)
                .satisfies(e -> {
                    BizException ex = (BizException) e;
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.RATE_LIMITED);
                    assertThat((Object) ex.getData()).isEqualTo(Map.of("retry_after_seconds", 18L));
                    assertThat(ex.getMessage()).contains("18 秒");
                });
    }

    @Test
    void recheckEndpointSharesSamePayloadAndLimit() {
        setUser("NORMAL");
        when(permissionService.buildRoutes(7L)).thenReturn(List.of());
        when(noPermissionService.checkRateLimit("jti-001")).thenReturn(0L);

        Map<String, Object> data = controller.recheckPermissions().data();
        assertThat(data).containsEntry("account_status", "NORMAL");
        verify(noPermissionService).checkRateLimit("jti-001");
    }

    @Test
    void normalGetDoesNotConsumeRateLimit() {
        setUser("NORMAL");
        when(permissionService.buildRoutes(7L)).thenReturn(List.of());

        controller.permissions(false);
        verify(noPermissionService, never()).checkRateLimit(anyString());
    }
}
