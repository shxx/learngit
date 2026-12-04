package com.wehotel.ledger.distribution.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.web.TraceContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;

/**
 * open-api HMAC 通道（契约规范 §2.4 / 附录 A.2）：
 * string_to_sign = METHOD + "\n" + PATH + "\n" + timestamp + "\n" + HEX(SHA256(body))；
 * signature = HEX(HMAC-SHA256(client_secret, string_to_sign))。
 * 失败统一 40106；每次调用（含失败）写 api_call_log。
 * 仅在 open-api 应用通过 FilterRegistrationBean 装配（admin-app 不启用 HMAC 通道）。
 */
public class HmacAuthFilter extends OncePerRequestFilter {

    public static final String ATTR_PRINCIPAL = "ledger.apiApp";
    private static final long MAX_SKEW_MILLIS = 5 * 60 * 1000L;
    private static final String HMAC_ALGORITHM = "HmacSHA256";

    private final ApiAppStore apiAppStore;
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public HmacAuthFilter(ApiAppStore apiAppStore, JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.apiAppStore = apiAppStore;
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/v1/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        long startedAt = System.currentTimeMillis();
        CachedBodyRequest wrapped = new CachedBodyRequest(request);
        String clientId = request.getHeader("X-Client-Id");
        int resultCode = 0;
        int httpStatus = 200;
        try {
            ApiAppPrincipal principal = authenticate(wrapped, clientId);
            wrapped.setAttribute(ATTR_PRINCIPAL, principal);
            filterChain.doFilter(wrapped, response);
            httpStatus = response.getStatus();
            if (httpStatus >= 400) {
                resultCode = httpStatus;
            }
        } catch (BizException e) {
            resultCode = e.getErrorCode().code();
            httpStatus = e.getErrorCode().httpStatus();
            writeError(response, e.getErrorCode(), e.getMessage());
        } finally {
            recordCall(clientId, request, httpStatus, resultCode, System.currentTimeMillis() - startedAt);
        }
    }

    private ApiAppPrincipal authenticate(CachedBodyRequest request, String clientId) {
        String timestamp = request.getHeader("X-Timestamp");
        String signature = request.getHeader("X-Signature");
        if (isBlank(clientId) || isBlank(timestamp) || isBlank(signature)) {
            throw new BizException(ErrorCode.SIGNATURE_INVALID);
        }
        long timestampMillis;
        try {
            timestampMillis = Long.parseLong(timestamp.trim());
        } catch (NumberFormatException e) {
            throw new BizException(ErrorCode.SIGNATURE_INVALID);
        }
        if (Math.abs(System.currentTimeMillis() - timestampMillis) > MAX_SKEW_MILLIS) {
            throw new BizException(ErrorCode.SIGNATURE_INVALID);
        }
        Optional<ApiAppStore.ApiApp> found = apiAppStore.findByClientId(clientId.trim());
        if (found.isEmpty() || !"ACTIVE".equals(found.get().status())) {
            throw new BizException(ErrorCode.SIGNATURE_INVALID);
        }
        ApiAppStore.ApiApp app = found.get();
        String stringToSign = request.getMethod() + "\n" + request.getRequestURI() + "\n"
                + timestamp.trim() + "\n" + sha256Hex(request.cachedBody());
        String expected = hexHmacSha256(app.secret(), stringToSign);
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                signature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8))) {
            throw new BizException(ErrorCode.SIGNATURE_INVALID);
        }
        return new ApiAppPrincipal(app.appId(), app.clientId(), app.authorizedStores(), app.authorizedFields());
    }

    private void writeError(HttpServletResponse response, ErrorCode errorCode, String message) throws IOException {
        response.setStatus(errorCode.httpStatus());
        response.setContentType("application/json;charset=UTF-8");
        ApiResponse<Void> body = ApiResponse.error(errorCode.code(), message, null);
        response.getWriter().write(objectMapper.writeValueAsString(body));
    }

    private void recordCall(String clientId, HttpServletRequest request, int httpStatus,
                            int resultCode, long elapsedMs) {
        try {
            jdbcTemplate.update("""
                            insert into api_call_log (client_id, method, path, http_status, result_code,
                                                      elapsed_ms, ip, created_at)
                            values (?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                    clientId,
                    request.getMethod(),
                    request.getRequestURI(),
                    httpStatus,
                    resultCode,
                    elapsedMs,
                    request.getRemoteAddr(),
                    LocalDateTime.now());
        } catch (RuntimeException ignored) {
            // 日志失败不影响主流程
        }
    }

    private String sha256Hex(byte[] body) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(body));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private String hexHmacSha256(String secret, String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HMAC-SHA256 unavailable", e);
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static final class CachedBodyRequest extends HttpServletRequestWrapper {

        private final byte[] body;

        private CachedBodyRequest(HttpServletRequest request) {
            super(request);
            try {
                this.body = request.getInputStream().readAllBytes();
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }

        private byte[] cachedBody() {
            return body;
        }

        @Override
        public ServletInputStream getInputStream() {
            ByteArrayInputStream source = new ByteArrayInputStream(body);
            return new ServletInputStream() {
                @Override
                public boolean isFinished() {
                    return source.available() == 0;
                }

                @Override
                public boolean isReady() {
                    return true;
                }

                @Override
                public void setReadListener(ReadListener readListener) {
                    throw new UnsupportedOperationException();
                }

                @Override
                public int read() {
                    return source.read();
                }
            };
        }

        @Override
        public BufferedReader getReader() {
            return new BufferedReader(new InputStreamReader(getInputStream(), StandardCharsets.UTF_8));
        }
    }
}
