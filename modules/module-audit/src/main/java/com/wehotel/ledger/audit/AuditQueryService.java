package com.wehotel.ledger.audit;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wehotel.ledger.common.api.PageResult;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.audit.spi.StoreOrgPathPort;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 契约 14.1 操作日志、14.2 字段快照、14.3 门店时间轴查询（只读）。
 */
@Service
public class AuditQueryService {

    private static final Map<String, String> SNAKE_TO_CAMEL = Map.of(
            "owner_id_no", "ownerIdNo",
            "bank_account", "bankAccount",
            "manager_phone", "managerPhone",
            "owner_phone", "ownerPhone",
            "rent_amount", "rentAmount");

    public record Operator(String userId, String name) {
    }

    public record AuditLogItem(String id, String type, Operator operator, LocalDateTime time,
                               String ip, String target, Map<String, Object> detail, String sourceRef) {
    }

    public record FieldSnapshotItem(String id, String storeCode, String field, Object before,
                                    Object after, Operator operator, LocalDateTime time,
                                    String ip, String sourceRef) {
    }

    public record TimelineItem(String id, String storeCode, String type, String fromStatus,
                               String toStatus, String content, Operator operator,
                               LocalDate effectiveDate, LocalDateTime occurredAt, String sourceRef) {
    }

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;
    private final AuditRecorder auditRecorder;
    private final ObjectProvider<StoreOrgPathPort> orgPathPort;

    public AuditQueryService(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper,
                             AuditRecorder auditRecorder, ObjectProvider<StoreOrgPathPort> orgPathPort) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
        this.auditRecorder = auditRecorder;
        this.orgPathPort = orgPathPort;
    }

    public PageResult<AuditLogItem> queryLogs(String type, String keyword, String target,
                                              String from, String to, int page, int size) {
        StringBuilder where = new StringBuilder(" where 1 = 1");
        List<Object> args = new ArrayList<>();
        if (StringUtils.hasText(type)) {
            where.append(" and action_type = ?");
            args.add(toActionType(type.trim()));
        }
        if (StringUtils.hasText(keyword)) {
            where.append(" and (operator_name like ? or biz_id like ? or store_code like ?)");
            String like = "%" + keyword.trim() + "%";
            args.add(like);
            args.add(like);
            args.add(like);
        }
        if (StringUtils.hasText(target)) {
            where.append(" and (biz_id = ? or store_code = ?)");
            args.add(target.trim());
            args.add(target.trim());
        }
        appendTimeRange(where, args, from, to);
        long total = jdbcTemplate.queryForObject("select count(*) from audit_log" + where,
                Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(size);
        pageArgs.add((page - 1) * size);
        List<AuditLogItem> list = jdbcTemplate.query("""
                        select id, action_type, operator_id, operator_name, created_at, ip,
                               biz_id, store_code, detail_json, source_ref
                        from audit_log
                        """ + where + " order by created_at desc, id desc limit ? offset ?",
                (rs, rowNum) -> toLogItem(rs), pageArgs.toArray());
        return new PageResult<>(list, total, page, size);
    }

    public PageResult<FieldSnapshotItem> queryFieldSnapshots(String storeCode, String field,
                                                             String from, String to, int page, int size) {
        StringBuilder where = new StringBuilder(" where 1 = 1");
        List<Object> args = new ArrayList<>();
        if (StringUtils.hasText(storeCode)) {
            where.append(" and store_code = ?");
            args.add(storeCode.trim());
        }
        if (StringUtils.hasText(field)) {
            where.append(" and field_key = ?");
            args.add(field.trim());
        }
        appendTimeRange(where, args, from, to);
        long total = jdbcTemplate.queryForObject("select count(*) from field_snapshot" + where,
                Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(size);
        pageArgs.add((page - 1) * size);
        List<FieldSnapshotItem> list = jdbcTemplate.query("""
                        select id, store_code, field_key, before_value, after_value,
                               operator_id, operator_name, created_at, ip, source_ref
                        from field_snapshot
                        """ + where + " order by created_at desc, id desc limit ? offset ?",
                (rs, rowNum) -> toSnapshotItem(rs), pageArgs.toArray());
        return new PageResult<>(list, total, page, size);
    }

    public PageResult<TimelineItem> timeline(String storeCode, String type, String from, String to,
                                             int page, int size) {
        UserContext user = CurrentUserHolder.require();
        StoreOrgPathPort port = orgPathPort.getIfAvailable();
        String orgPath = port == null ? null : port.orgPathOf(storeCode);
        if (orgPath == null) {
            throw new BizException(ErrorCode.NOT_FOUND);
        }
        if (!user.dataScope().allows(orgPath)) {
            auditRecorder.recordPermissionDenied(storeCode,
                    "account=" + user.accountId() + ",timeline,org_path=" + orgPath);
            throw new BizException(ErrorCode.DATA_SCOPE_DENIED);
        }
        StringBuilder where = new StringBuilder(" where store_code = ?");
        List<Object> args = new ArrayList<>();
        args.add(storeCode);
        if (StringUtils.hasText(type)) {
            where.append(" and action_type = ?");
            args.add("STATUS_CHANGE".equals(type.trim()) ? "STATUS_CHANGE" : toActionType(type.trim()));
        }
        appendTimeRange(where, args, from, to);
        long total = jdbcTemplate.queryForObject("select count(*) from audit_log" + where,
                Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(size);
        pageArgs.add((page - 1) * size);
        List<TimelineItem> list = jdbcTemplate.query("""
                        select id, store_code, action_type, detail_json, operator_id, operator_name,
                               created_at, source_ref
                        from audit_log
                        """ + where + " order by created_at desc, id desc limit ? offset ?",
                (rs, rowNum) -> toTimelineItem(rs), pageArgs.toArray());
        return new PageResult<>(list, total, page, size);
    }

    private AuditLogItem toLogItem(ResultSet rs) throws SQLException {
        Long operatorId = rs.getObject("operator_id", Long.class);
        return new AuditLogItem(
                String.valueOf(rs.getLong("id")),
                toContractType(rs.getString("action_type")),
                new Operator(operatorId == null ? null : String.valueOf(operatorId), rs.getString("operator_name")),
                rs.getTimestamp("created_at").toLocalDateTime(),
                rs.getString("ip"),
                rs.getString("biz_id") != null ? rs.getString("biz_id") : rs.getString("store_code"),
                parseDetail(rs.getString("detail_json")),
                rs.getString("source_ref"));
    }

    private FieldSnapshotItem toSnapshotItem(ResultSet rs) throws SQLException {
        Long operatorId = rs.getObject("operator_id", Long.class);
        String fieldKey = rs.getString("field_key");
        Object before = maskSnapshot(fieldKey, rs.getString("before_value"));
        Object after = maskSnapshot(fieldKey, rs.getString("after_value"));
        return new FieldSnapshotItem(
                String.valueOf(rs.getLong("id")),
                rs.getString("store_code"),
                fieldKey,
                before,
                after,
                new Operator(operatorId == null ? null : String.valueOf(operatorId), rs.getString("operator_name")),
                rs.getTimestamp("created_at").toLocalDateTime(),
                rs.getString("ip"),
                rs.getString("source_ref"));
    }

    private TimelineItem toTimelineItem(ResultSet rs) throws SQLException {
        Long operatorId = rs.getObject("operator_id", Long.class);
        Map<String, Object> detail = parseDetail(rs.getString("detail_json"));
        String actionType = rs.getString("action_type");
        String fromStatus = detail.get("before_status") == null ? null : String.valueOf(detail.get("before_status"));
        String toStatus = detail.get("after_status") == null ? null : String.valueOf(detail.get("after_status"));
        return new TimelineItem(
                String.valueOf(rs.getLong("id")),
                rs.getString("store_code"),
                "STATUS_CHANGE".equals(actionType) ? "STATUS_CHANGE" : "FIELD_CHANGE",
                fromStatus,
                toStatus,
                detail.isEmpty() ? actionType : objectMapper.valueToTree(detail).toString(),
                new Operator(operatorId == null ? null : String.valueOf(operatorId), rs.getString("operator_name")),
                null,
                rs.getTimestamp("created_at").toLocalDateTime(),
                rs.getString("source_ref"));
    }

    private Object maskSnapshot(String fieldKey, String value) {
        if (value == null) {
            return null;
        }
        String camel = SNAKE_TO_CAMEL.get(fieldKey);
        if (camel == null) {
            return value;
        }
        UserContext user = CurrentUserHolder.require();
        String level = user.fieldLevel(camel);
        return "FULL".equals(level) ? value : com.wehotel.ledger.common.security.SensitiveFields.MASK;
    }

    private void appendTimeRange(StringBuilder where, List<Object> args, String from, String to) {
        if (StringUtils.hasText(from)) {
            where.append(" and created_at >= ?");
            args.add(parseDateTime(from, false));
        }
        if (StringUtils.hasText(to)) {
            where.append(" and created_at <= ?");
            args.add(parseDateTime(to, true));
        }
    }

    private LocalDateTime parseDateTime(String value, boolean endOfDay) {
        String trimmed = value.trim();
        try {
            if (trimmed.length() == 10) {
                LocalDate date = LocalDate.parse(trimmed);
                return endOfDay ? date.atTime(23, 59, 59) : date.atStartOfDay();
            }
            return LocalDateTime.parse(trimmed.replace(' ', 'T'));
        } catch (RuntimeException e) {
            throw new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                    Map.of("field_errors", List.of(new com.wehotel.ledger.common.error.FieldErrorItem(
                            "from/to", "时间格式须为 yyyy-MM-dd 或 yyyy-MM-ddTHH:mm:ss"))));
        }
    }

    private Map<String, Object> parseDetail(String json) {
        if (json == null || json.isBlank()) {
            return new HashMap<>();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {
            });
        } catch (Exception e) {
            return new HashMap<>();
        }
    }

    private String toActionType(String contractType) {
        return switch (contractType) {
            case "create" -> "STORE_CREATE";
            case "edit" -> "STORE_UPDATE";
            case "delete" -> "STORE_DELETE";
            case "login" -> "LOGIN";
            case "export" -> "EXPORT";
            case "import" -> "IMPORT";
            case "approve" -> "APPROVE";
            case "withdraw" -> "WITHDRAW";
            case "delegate" -> "DELEGATE";
            case "permission_change" -> "ACCOUNT_ROLES";
            case "api_call" -> "API_CALL";
            case "permission_denied" -> "PERMISSION_DENIED";
            case "account_freeze" -> "ACCOUNT_STATUS";
            default -> contractType.toUpperCase();
        };
    }

    private String toContractType(String actionType) {
        if (actionType == null) {
            return null;
        }
        if (actionType.contains("CREATE")) {
            return "create";
        }
        if (actionType.contains("UPDATE") || actionType.startsWith("ORG_")) {
            return "edit";
        }
        if (actionType.contains("DELETE")) {
            return "delete";
        }
        if ("LOGIN".equals(actionType) || "LOGOUT".equals(actionType)) {
            return "login";
        }
        if ("EXPORT".equals(actionType)) {
            return "export";
        }
        if ("IMPORT".equals(actionType)) {
            return "import";
        }
        if ("PERMISSION_DENIED".equals(actionType)) {
            return "permission_denied";
        }
        if ("ACCOUNT_STATUS".equals(actionType)) {
            return "account_freeze";
        }
        if (actionType.startsWith("ROLE_")) {
            return "permission_change";
        }
        if ("API_CALL".equals(actionType)) {
            return "api_call";
        }
        return actionType.toLowerCase();
    }
}
