package com.wehotel.ledger.iam.feishu;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.security.PublicApi;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/** HOTE-14 §7.1/7.2：飞书登录入口（302）与授权码换登录态（JSON），均匿名放行。 */
@RestController
@RequestMapping("/v1/auth/feishu")
public class FeishuAuthController {

    public record CallbackRequest(@NotBlank String code, @NotBlank String state) {
    }

    private final FeishuLoginService loginService;

    public FeishuAuthController(FeishuLoginService loginService) {
        this.loginService = loginService;
    }

    @PublicApi
    @GetMapping("/authorize")
    public ResponseEntity<Void> authorize(
            @RequestParam(value = "redirect_url", required = false) String redirectUrl) {
        FeishuLoginService.AuthorizeResult result = loginService.authorize(redirectUrl);
        return ResponseEntity.status(302)
                .header(HttpHeaders.LOCATION, result.authorizeUrl())
                .build();
    }

    @PublicApi
    @PostMapping("/callback")
    public ApiResponse<Map<String, Object>> callback(@Valid @RequestBody CallbackRequest request,
                                                     HttpServletRequest servletRequest) {
        FeishuLoginService.CallbackResult result = loginService.callback(
                request.code(), request.state(), clientIp(servletRequest));
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("access_token", result.accessToken());
        data.put("token_type", result.tokenType());
        data.put("expires_in", result.expiresIn());
        Map<String, Object> user = new LinkedHashMap<>();
        user.put("id", result.accountId());
        user.put("name", result.name());
        user.put("roles", result.roles());
        data.put("user", user);
        data.put("is_new_account", result.newAccount());
        data.put("redirect_url", result.redirectUrl());
        return ApiResponse.ok(data);
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
