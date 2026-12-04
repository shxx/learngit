package com.wehotel.ledger.masterdata.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Optional;

/**
 * 写接口幂等（架构 §6.3）。DB 唯一约束 (account_id, idem_key) 兜底；
 * 用 INSERT IGNORE 落库，避免并发重复时污染业务事务。
 */
@Component
public class IdempotencyService {

    private final JdbcTemplate jdbcTemplate;

    public IdempotencyService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<String> findResult(Long accountId, String idemKey, String endpoint) {
        if (idemKey == null || idemKey.isBlank()) {
            return Optional.empty();
        }
        return jdbcTemplate.query("""
                        select result_json from idempotency_record
                        where account_id = ? and idem_key = ? and endpoint = ?
                        """,
                rs -> rs.next() ? Optional.ofNullable(rs.getString("result_json")) : Optional.empty(),
                accountId, idemKey, endpoint);
    }

    public void save(Long accountId, String idemKey, String endpoint, String resultJson) {
        if (idemKey == null || idemKey.isBlank()) {
            return;
        }
        jdbcTemplate.update("""
                        insert ignore into idempotency_record (idem_key, account_id, endpoint, result_json, created_at)
                        values (?, ?, ?, ?, ?)
                        """,
                idemKey, accountId, endpoint, resultJson, LocalDateTime.now());
    }
}
