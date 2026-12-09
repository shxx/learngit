package com.wehotel.ledger.iam.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.common.security.PublicApi;
import com.wehotel.ledger.iam.config.NoPermissionProperties;
import com.wehotel.ledger.iam.service.LoginService;
import com.wehotel.ledger.iam.service.NoPermissionService;
import com.wehotel.ledger.iam.service.PermissionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 契约 1.1 登录、1.2 注销、1.6 权限元数据、1.8 MFA（SSO 1.3 待 D-05 确认）。
 */
@RestController
@RequestMapping("/v1/auth")
public class AuthController {

    public record LoginRequest(@NotBlank String account, @NotBlank String password) {
    }

    public record MfaRequest(@NotBlank String loginToken,
                             @NotBlank @Pattern(regexp = "\\d{6}", message = "动态码须为 6 位数字") String code) {
    }

    private final LoginService loginService;
    private final PermissionService permissionService;
    private final NoPermissionService noPermissionService;

    public AuthController(LoginService loginService, PermissionService permissionService,
                          NoPermissionService noPermissionService) {
        this.loginService = loginService;
        this.permissionService = permissionService;
        this.noPermissionService = noPermissionService;
    }

    @PublicApi
    @PostMapping("/login")
    public ApiResponse<Map<String, Object>> login(@Valid @RequestBody LoginRequest request,
                                                  HttpServletRequest servletRequest) {
        LoginService.LoginResult result = loginService.login(request.account(), request.password(),
                clientIp(servletRequest));
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("mfa_required", result.mfaRequired());
        if (result.loginToken() != null) {
            data.put("login_token", result.loginToken());
        }
        if (result.accessToken() != null) {
            data.put("access_token", result.accessToken());
            data.put("token_type", result.tokenType());
            data.put("expires_in", result.expiresIn());
        }
        return ApiResponse.ok(data);
    }

    @PublicApi
    @PostMapping("/mfa")
    public ApiResponse<Map<String, Object>> verifyMfa(@Valid @RequestBody MfaRequest request,
                                                      HttpServletRequest servletRequest) {
        LoginService.LoginResult result = loginService.verifyMfa(request.loginToken(), request.code(),
                clientIp(servletRequest));
        return ApiResponse.ok(Map.of(
                "access_token", result.accessToken(),
                "token_type", result.tokenType(),
                "expires_in", result.expiresIn()));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@RequestHeader(value = "Authorization", required = false) String authorization,
                                    HttpServletRequest servletRequest) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new BizException(ErrorCode.UNAUTHENTICATED);
        }
        loginService.logout(authorization.substring(7).trim(), clientIp(servletRequest));
        return ApiResponse.ok();
    }

    /**
     * 契约 1.6 权限元数据。路由非空时保持既有字段不变；
     * 路由为空时额外返回 account_status / ticket_code / login_time / admin_contact，
     * 供前端区分 A 态（未开通权限）与 B 态（账号暂不可用）。
     *
     * <p>传入 {@code recheck=true} 时启用服务端 30 秒限频（PRD AC-07），
     * 超限返回业务码 42901，data.retry_after_seconds 为剩余秒数。</p>
     */
    @GetMapping("/permissions")
    public ApiResponse<Map<String, Object>> permissions(
            @RequestParam(value = "recheck", required = false, defaultValue = "false") boolean recheck) {
        if (recheck) {
            enforceRecheckLimit();
        }
        return ApiResponse.ok(buildPermissionData());
    }

    /**
     * 重新检测权限专用接口（与 GET ?recheck=true 等价，供前端按习惯选用）。
     * 服务端限频 30 秒/次，防止绕过前端节流。
     */
    @PostMapping("/permissions/recheck")
    public ApiResponse<Map<String, Object>> recheckPermissions() {
        enforceRecheckLimit();
        return ApiResponse.ok(buildPermissionData());
    }

    private void enforceRecheckLimit() {
        UserContext user = CurrentUserHolder.require();
        long retryAfter = noPermissionService.checkRateLimit(user.sessionId());
        if (retryAfter > 0) {
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("retry_after_seconds", retryAfter);
            throw new BizException(ErrorCode.RATE_LIMITED,
                    "请 " + retryAfter + " 秒后再试", data);
        }
    }

    private Map<String, Object> buildPermissionData() {
        UserContext user = CurrentUserHolder.require();
        List<Map<String, Object>> routes = permissionService.buildRoutes(user.accountId());

        Map<String, Object> account = new LinkedHashMap<>();
        account.put("id", String.valueOf(user.accountId()));
        account.put("name", user.accountName());
        account.put("domain", user.domain());
        Map<String, Object> dataScope = new LinkedHashMap<>();
        dataScope.put("type", user.dataScope().type());
        dataScope.put("org_ids", user.dataScope().orgIds());
        dataScope.put("org_paths", user.dataScope().orgPaths());
        Map<String, Object> organization = new LinkedHashMap<>();
        organization.put("org_id", user.orgId() == null ? null : String.valueOf(user.orgId()));
        organization.put("org_path", user.orgPath());

        Map<String, Object> data = new LinkedHashMap<>();

        if (routes.isEmpty()) {
            // 空权限场景（PRD AC-03）：仅返回本人账号标识 + 无权限页所需最小元数据，
            // 不返回权限码、数据范围、字段授权、组织路径等任何业务数据或系统结构信息。
            String accountStatus = user.accountStatus() == null ? "NORMAL" : user.accountStatus();
            Instant loginInstant = parseLoginTime(user.loginTime());
            String loginTime = noPermissionService.loginTime(loginInstant);
            String ticketCode = noPermissionService.ticketCode(user.sessionId(), loginInstant);

            data.put("routes", routes);
            data.put("account", account);
            data.put("roles", user.roles());
            data.put("account_status", accountStatus);
            data.put("ticket_code", ticketCode);
            data.put("login_time", loginTime);
            data.put("admin_contact", buildAdminContact(noPermissionService.adminContact()));

            String reason = "NORMAL".equals(accountStatus) ? "NO_ROLE_OR_MENU_PERMISSION" : "ACCOUNT_" + accountStatus;
            noPermissionService.recordEmptyPermission(user, reason, ticketCode);
            return data;
        }

        // 有权限用户：保持既有契约字段不变，避免回归。
        data.put("routes", routes);
        data.put("buttons", List.copyOf(user.permissions()));
        data.put("account", account);
        data.put("roles", user.roles());
        data.put("permissions", List.copyOf(user.permissions()));
        data.put("data_scope", dataScope);
        data.put("field_permissions", user.fieldPermissions());
        data.put("organization", organization);
        return data;
    }

    private java.time.Instant parseLoginTime(String value) {
        if (value == null || value.isBlank()) {
            return java.time.Instant.now();
        }
        try {
            return java.time.Instant.parse(value);
        } catch (RuntimeException e) {
            return java.time.Instant.now();
        }
    }

    private Map<String, Object> buildAdminContact(NoPermissionProperties.Contact contact) {
        Map<String, Object> result = new LinkedHashMap<>();
        if (contact == null) {
            return result;
        }
        if (contact.displayName() != null && !contact.displayName().isBlank()) {
            result.put("display_name", contact.displayName());
        }
        if (contact.email() != null && !contact.email().isBlank()) {
            result.put("email", contact.email());
        }
        if (contact.im() != null && !contact.im().isBlank()) {
            result.put("im", contact.im());
        }
        if (contact.ticketUrl() != null && !contact.ticketUrl().isBlank()) {
            result.put("ticket_url", contact.ticketUrl());
        }
        return result;
    }

    @PublicApi
    @GetMapping("/sso/authorize")
    public ApiResponse<Void> ssoAuthorize(@RequestParam(value = "redirect_uri", required = false) String redirectUri) {
        throw new BizException(ErrorCode.SSO_UNAVAILABLE,
                "集团 SSO 协议待确认（D-05），请使用本地账号 + MFA 登录");
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
