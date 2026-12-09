package com.wehotel.ledger.iam.auth;

import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.iam.config.SecurityProperties;
import com.wehotel.ledger.iam.entity.Account;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

@Service
public class TokenService {

    public static final String TYPE_ACCESS = "ACCESS";
    public static final String TYPE_LOGIN = "LOGIN";

    /**
     * token 载荷。issuedAt 为本次登录签发时间，用作「登录时间」展示与提示编码的会话锚点：
     * 同一会话内不变，重新登录后才变化，保证报障编码稳定。
     */
    public record TokenPayload(Long accountId, String name, String domain, String type, String jti,
                               Instant issuedAt, Instant expiresAt) {
    }

    private final SecretKey key;
    private final long accessTtlSeconds;
    private final long loginTtlSeconds;

    public TokenService(SecurityProperties properties) {
        byte[] secret = Base64.getDecoder().decode(properties.jwtSecret());
        if (secret.length < 32) {
            throw new IllegalArgumentException("ledger.security.jwt-secret must be at least 32 bytes (Base64)");
        }
        this.key = Keys.hmacShaKeyFor(secret);
        this.accessTtlSeconds = properties.accessTokenTtlSeconds();
        this.loginTtlSeconds = properties.loginTokenTtlSeconds();
    }

    public String issueAccessToken(Account account) {
        return issue(account, TYPE_ACCESS, accessTtlSeconds);
    }

    public String issueLoginToken(Account account) {
        return issue(account, TYPE_LOGIN, loginTtlSeconds);
    }

    public long accessTokenTtlSeconds() {
        return accessTtlSeconds;
    }

    public long loginTokenTtlSeconds() {
        return loginTtlSeconds;
    }

    public TokenPayload parse(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(key).build()
                    .parseSignedClaims(token).getPayload();
            return new TokenPayload(
                    Long.valueOf(claims.getSubject()),
                    claims.get("name", String.class),
                    claims.get("domain", String.class),
                    claims.get("typ", String.class),
                    claims.getId(),
                    claims.getIssuedAt() == null
                            ? claims.getExpiration().toInstant().minusSeconds(accessTtlSeconds)
                            : claims.getIssuedAt().toInstant(),
                    claims.getExpiration().toInstant());
        } catch (JwtException | IllegalArgumentException | NullPointerException e) {
            throw new BizException(ErrorCode.UNAUTHENTICATED);
        }
    }

    private String issue(Account account, String type, long ttlSeconds) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(account.getId()))
                .id(UUID.randomUUID().toString())
                .claim("name", account.getName())
                .claim("domain", account.getDomain())
                .claim("typ", type)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(ttlSeconds)))
                .signWith(key)
                .compact();
    }
}
