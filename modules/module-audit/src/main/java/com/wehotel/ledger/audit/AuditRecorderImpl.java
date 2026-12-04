package com.wehotel.ledger.audit;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.audit.FieldChange;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.common.web.TraceContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * append-only 审计写入：仅 INSERT，与业务变更同事务（架构 §5.2）。
 * 审计表应用账号权限由运维授予 INSERT/SELECT，见 README。
 */
@Service
public class AuditRecorderImpl implements AuditRecorder {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public AuditRecorderImpl(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @Override
    public void record(AuditEntry entry) {
        UserContext user = CurrentUserHolder.currentOrNull();
        jdbcTemplate.update("""
                        insert into audit_log (created_at, trace_id, action_type, biz_type, biz_id,
                                               store_code, result, source_ref, detail_json,
                                               operator_id, operator_name, ip)
                        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                LocalDateTime.now(),
                TraceContext.currentTraceId(),
                entry.actionType(),
                entry.bizType(),
                entry.bizId(),
                entry.storeCode(),
                entry.result() == null ? "SUCCESS" : entry.result(),
                entry.sourceRef(),
                toJson(entry.detail()),
                user == null ? null : user.accountId(),
                user == null ? null : user.accountName(),
                user == null ? null : user.ip());
    }

    @Override
    public void recordFieldChanges(String bizType, String bizId, String storeCode, String sourceRef,
                                   List<FieldChange> changes) {
        if (changes == null || changes.isEmpty()) {
            return;
        }
        UserContext user = CurrentUserHolder.currentOrNull();
        LocalDateTime now = LocalDateTime.now();
        List<Object[]> batch = changes.stream().map(change -> new Object[]{
                now,
                bizType,
                bizId,
                storeCode,
                sourceRef,
                change.field(),
                change.before() == null ? null : String.valueOf(change.before()),
                change.after() == null ? null : String.valueOf(change.after()),
                user == null ? null : user.accountId(),
                user == null ? null : user.accountName(),
                user == null ? null : user.ip()
        }).toList();
        jdbcTemplate.batchUpdate("""
                        insert into field_snapshot (created_at, biz_type, biz_id, store_code, source_ref,
                                                    field_key, before_value, after_value,
                                                    operator_id, operator_name, ip)
                        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """, batch);
    }

    @Override
    public void recordPermissionDenied(String target, String detail) {
        record(new AuditEntry("PERMISSION_DENIED", "ACCESS", target, null, "DENIED", null,
                detail == null ? Map.of() : Map.of("detail", detail)));
    }

    private String toJson(Map<String, Object> detail) {
        if (detail == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(detail);
        } catch (JsonProcessingException e) {
            return "{\"serialization_error\":true}";
        }
    }
}
