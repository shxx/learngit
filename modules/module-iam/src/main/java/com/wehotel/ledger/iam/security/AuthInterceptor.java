package com.wehotel.ledger.iam.security;

import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.PublicApi;
import com.wehotel.ledger.common.security.RequirePermission;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.iam.auth.TokenService;
import com.wehotel.ledger.iam.entity.Account;
import com.wehotel.ledger.iam.repository.AccountRepository;
import com.wehotel.ledger.iam.repository.RevokedTokenRepository;
import com.wehotel.ledger.iam.service.PermissionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import java.time.LocalDateTime;
import java.util.Arrays;

/**
 * 认证 → 功能权限 → 业务规则 的拦截器链首段（架构 §3.3）。
 * 数据范围校验由业务服务通过 {@code AccessGuard} 执行。
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    private final TokenService tokenService;
    private final RevokedTokenRepository revokedTokenRepository;
    private final AccountRepository accountRepository;
    private final PermissionService permissionService;

    public AuthInterceptor(TokenService tokenService,
                           RevokedTokenRepository revokedTokenRepository,
                           AccountRepository accountRepository,
                           PermissionService permissionService) {
        this.tokenService = tokenService;
        this.revokedTokenRepository = revokedTokenRepository;
        this.accountRepository = accountRepository;
        this.permissionService = permissionService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!(handler instanceof HandlerMethod handlerMethod)) {
            return true;
        }
        if (isPublic(handlerMethod)) {
            return true;
        }
        String token = bearerToken(request);
        if (token == null) {
            throw new BizException(ErrorCode.UNAUTHENTICATED);
        }
        TokenService.TokenPayload payload = tokenService.parse(token);
        if (!TokenService.TYPE_ACCESS.equals(payload.type()) || revokedTokenRepository.existsById(payload.jti())) {
            throw new BizException(ErrorCode.UNAUTHENTICATED);
        }
        Account account = accountRepository.findById(payload.accountId())
                .orElseThrow(() -> new BizException(ErrorCode.UNAUTHENTICATED));
        boolean expired = account.getAccountExpireAt() != null
                && account.getAccountExpireAt().isBefore(LocalDateTime.now());
        if (Account.STATUS_FROZEN.equals(account.getStatus()) || expired) {
            throw new BizException(ErrorCode.ACCOUNT_FROZEN);
        }
        UserContext context = permissionService.buildContext(account.getId(), clientIp(request));
        CurrentUserHolder.set(context);
        RequirePermission required = resolvePermission(handlerMethod);
        if (required != null && Arrays.stream(required.value()).noneMatch(context::hasPermission)) {
            throw new BizException(ErrorCode.NO_PERMISSION);
        }
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                                Object handler, Exception ex) {
        CurrentUserHolder.clear();
    }

    private boolean isPublic(HandlerMethod handlerMethod) {
        return AnnotatedElementUtils.hasAnnotation(handlerMethod.getMethod(), PublicApi.class)
                || AnnotatedElementUtils.hasAnnotation(handlerMethod.getBeanType(), PublicApi.class);
    }

    private RequirePermission resolvePermission(HandlerMethod handlerMethod) {
        RequirePermission methodLevel = AnnotatedElementUtils.findMergedAnnotation(
                handlerMethod.getMethod(), RequirePermission.class);
        if (methodLevel != null) {
            return methodLevel;
        }
        return AnnotatedElementUtils.findMergedAnnotation(handlerMethod.getBeanType(), RequirePermission.class);
    }

    private String bearerToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            return null;
        }
        String token = header.substring(7).trim();
        return token.isEmpty() ? null : token;
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
