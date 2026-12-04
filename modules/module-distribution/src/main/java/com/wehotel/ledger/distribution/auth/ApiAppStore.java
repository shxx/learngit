package com.wehotel.ledger.distribution.auth;

import com.wehotel.ledger.common.crypto.SensitiveDataCodec;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * api_app 凭证读取；secret 以 AES-GCM 加密存储（HMAC 验签需还原原文，故非单向哈希）。
 */
@Component
public class ApiAppStore {

    public record ApiApp(String appId, String clientId, String secret, String status,
                         Set<String> authorizedStores, Set<String> authorizedFields) {
    }

    private final JdbcTemplate jdbcTemplate;
    private final SensitiveDataCodec codec;

    public ApiAppStore(JdbcTemplate jdbcTemplate, SensitiveDataCodec codec) {
        this.jdbcTemplate = jdbcTemplate;
        this.codec = codec;
    }

    public Optional<ApiApp> findByClientId(String clientId) {
        return jdbcTemplate.query("""
                        select id, client_id, secret_cipher, status, authorized_stores, authorized_fields
                        from api_app where client_id = ?
                        """,
                rs -> {
                    if (!rs.next()) {
                        return Optional.empty();
                    }
                    return Optional.of(new ApiApp(
                            String.valueOf(rs.getLong("id")),
                            rs.getString("client_id"),
                            codec.decrypt(rs.getString("secret_cipher")),
                            rs.getString("status"),
                            split(rs.getString("authorized_stores")),
                            split(rs.getString("authorized_fields"))));
                }, clientId);
    }

    private Set<String> split(String value) {
        if (value == null || value.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(value.split(",")).map(String::trim)
                .filter(item -> !item.isEmpty()).collect(Collectors.toSet());
    }
}
