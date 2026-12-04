package com.wehotel.ledger.iam.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.common.security.PublicApi;
import com.wehotel.ledger.iam.service.LoginService;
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

    public AuthController(LoginService loginService) {
        this.loginService = loginService;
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

    @GetMapping("/permissions")
    public ApiResponse<Map<String, Object>> permissions() {
        UserContext user = CurrentUserHolder.require();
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
        data.put("account", account);
        data.put("roles", user.roles());
        data.put("permissions", List.copyOf(user.permissions()));
        data.put("data_scope", dataScope);
        data.put("field_permissions", user.fieldPermissions());
        data.put("organization", organization);
        return ApiResponse.ok(data);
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
