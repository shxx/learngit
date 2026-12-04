package com.wehotel.ledger.common.distribution;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

/**
 * 事务性 Outbox 写入：与业务变更同库同事务（架构 §7.5）；一期不引入 MQ。
 */
@Component
public class JdbcOutboxWriter implements OutboxWriter {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public JdbcOutboxWriter(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @Override
    public void write(String storeCode, long storeVersion, String eventType, Map<String, Object> payload) {
        jdbcTemplate.update("""
                        insert into outbox_event (event_id, store_code, store_version, event_type,
                                                  payload_json, status, retry_count, next_retry_at, created_at)
                        values (?, ?, ?, ?, ?, 'PENDING', 0, ?, ?)
                        """,
                UUID.randomUUID().toString(),
                storeCode,
                storeVersion,
                eventType,
                toJson(payload),
                LocalDateTime.now(),
                LocalDateTime.now());
    }

    private String toJson(Map<String, Object> payload) {
        try {
            return objectMapper.writeValueAsString(payload == null ? Map.of() : payload);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("failed to serialize outbox payload", e);
        }
    }
}
