package com.wehotel.ledger.masterdata.service;

import com.wehotel.ledger.common.crypto.SensitiveDataCodec;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.error.FieldErrorItem;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.DataScopeView;
import com.wehotel.ledger.common.security.SensitiveFields;
import com.wehotel.ledger.common.security.UserContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 门店多条件检索（契约 4.1）。从库读路径由数据源路由承接（M2 接入），此处按主库 JDBC 实现。
 * 列表不 JOIN 明细，合规标签批量补取，控制 P95（架构 §5.2）。
 */
@Service
public class StoreQueryService {

    private static final Map<String, String> SORT_COLUMNS = Map.of(
            "code", "code",
            "name", "name",
            "room_count", "room_count",
            "status", "status",
            "updated_at", "updated_at",
            "created_at", "created_at");

    public record StoreListQuery(String keyword, String code, String name, String brand, String businessMode,
                                 String regionOrgId, String cityOrgId, String status, String licenseStatus,
                                 LocalDate contractExpiryFrom, LocalDate contractExpiryTo, String complianceTag,
                                 int page, int size, String sort) {
    }

    private final JdbcTemplate jdbcTemplate;
    private final SensitiveDataCodec codec;

    public StoreQueryService(JdbcTemplate jdbcTemplate, SensitiveDataCodec codec) {
        this.jdbcTemplate = jdbcTemplate;
        this.codec = codec;
    }

    public Map<String, Object> list(StoreListQuery query) {
        UserContext user = CurrentUserHolder.require();
        StringBuilder where = new StringBuilder(" where s.deleted_flag = 0");
        List<Object> args = new ArrayList<>();
        appendFilters(where, args, query);
        appendScope(where, args, user.dataScope());

        String sortClause = resolveSort(query.sort());
        Long total = jdbcTemplate.queryForObject("select count(*) from store s" + where, Long.class,
                args.toArray());

        int size = Math.max(1, Math.min(query.size(), 200));
        int page = Math.max(1, query.page());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(size);
        pageArgs.add((long) (page - 1) * size);

        List<Map<String, Object>> rows = jdbcTemplate.query("""
                        select s.code, s.name, s.brand_code, s.business_mode, s.region_org_id, s.city_org_id,
                               s.city as city_name, s.status, s.room_count, s.address, s.manager_name,
                               s.manager_phone, s.version, s.updated_at
                        from store s
                        """ + where + " order by " + sortClause + " limit ? offset ?",
                (rs, rowNum) -> mapRow(rs, user), pageArgs.toArray());

        attachComplianceTags(rows);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("list", rows);
        data.put("total", total == null ? 0 : total);
        data.put("page", page);
        data.put("size", size);
        data.put("data_scope", scopeView(user.dataScope()));
        return data;
    }

    private void appendFilters(StringBuilder where, List<Object> args, StoreListQuery q) {
        if (StringUtils.hasText(q.keyword())) {
            where.append(" and (s.code like ? or s.name like ? or s.address like ?)");
            String like = "%" + q.keyword().trim() + "%";
            args.add(like);
            args.add(like);
            args.add(like);
        }
        if (StringUtils.hasText(q.code())) {
            where.append(" and s.code = ?");
            args.add(q.code().trim());
        }
        if (StringUtils.hasText(q.name())) {
            where.append(" and s.name like ?");
            args.add("%" + q.name().trim() + "%");
        }
        if (StringUtils.hasText(q.brand())) {
            where.append(" and s.brand_code = ?");
            args.add(q.brand().trim());
        }
        if (StringUtils.hasText(q.businessMode())) {
            where.append(" and s.business_mode = ?");
            args.add(q.businessMode().trim());
        }
        if (StringUtils.hasText(q.regionOrgId())) {
            where.append(" and s.region_org_id = ?");
            args.add(parseLong(q.regionOrgId(), "region_org_id"));
        }
        if (StringUtils.hasText(q.cityOrgId())) {
            where.append(" and s.city_org_id = ?");
            args.add(parseLong(q.cityOrgId(), "city_org_id"));
        }
        if (StringUtils.hasText(q.status())) {
            where.append(" and s.status = ?");
            args.add(q.status().trim());
        }
        if (StringUtils.hasText(q.complianceTag())) {
            where.append(" and exists (select 1 from store_tag t where t.store_code = s.code"
                    + " and t.active_flag = 1 and t.tag_code = ?)");
            args.add(q.complianceTag().trim());
        }
        // license_status / contract_expiry_* 依赖证照、合同模块数据，M2 接入后开启过滤（见 README 范围说明）。
    }

    private void appendScope(StringBuilder where, List<Object> args, DataScopeView scope) {
        if (scope == null || scope.unrestricted()) {
            return;
        }
        List<String> paths = scope.orgPaths();
        if (paths == null || paths.isEmpty()) {
            where.append(" and 1 = 0");
            return;
        }
        where.append(" and (");
        for (int i = 0; i < paths.size(); i++) {
            if (i > 0) {
                where.append(" or ");
            }
            where.append("s.org_path like ?");
            args.add(paths.get(i) + "%");
        }
        where.append(")");
    }

    private Map<String, Object> mapRow(ResultSet rs, UserContext user) throws SQLException {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("code", rs.getString("code"));
        row.put("name", rs.getString("name"));
        row.put("brand_code", rs.getString("brand_code"));
        row.put("business_mode", rs.getString("business_mode"));
        long regionId = rs.getLong("region_org_id");
        row.put("region_org_id", rs.wasNull() ? null : String.valueOf(regionId));
        long cityId = rs.getLong("city_org_id");
        row.put("city_org_id", rs.wasNull() ? null : String.valueOf(cityId));
        row.put("city_name", rs.getString("city_name"));
        row.put("status", rs.getString("status"));
        int roomCount = rs.getInt("room_count");
        row.put("room_count", rs.wasNull() ? null : roomCount);
        row.put("address", rs.getString("address"));
        row.put("manager_name", rs.getString("manager_name"));
        row.put("manager_phone", SensitiveFields.mask(user.fieldLevel("managerPhone"),
                codec.decrypt(rs.getString("manager_phone"))));
        row.put("compliance_tags", new ArrayList<Map<String, Object>>());
        row.put("version", rs.getInt("version"));
        LocalDateTime updatedAt = rs.getObject("updated_at", LocalDateTime.class);
        row.put("updated_at", updatedAt);
        return row;
    }

    @SuppressWarnings("unchecked")
    private void attachComplianceTags(List<Map<String, Object>> rows) {
        if (rows.isEmpty()) {
            return;
        }
        List<String> codes = rows.stream().map(row -> (String) row.get("code")).toList();
        String placeholders = String.join(",", codes.stream().map(c -> "?").toList());
        Map<String, List<Map<String, Object>>> byStore = new LinkedHashMap<>();
        jdbcTemplate.query("select store_code, tag_code, tag_label from store_tag"
                        + " where active_flag = 1 and store_code in (" + placeholders + ")",
                rs -> {
                    Map<String, Object> tag = new LinkedHashMap<>();
                    tag.put("code", rs.getString("tag_code"));
                    tag.put("label", rs.getString("tag_label"));
                    byStore.computeIfAbsent(rs.getString("store_code"), k -> new ArrayList<>()).add(tag);
                }, codes.toArray());
        for (Map<String, Object> row : rows) {
            row.put("compliance_tags",
                    byStore.getOrDefault((String) row.get("code"), new ArrayList<>()));
        }
    }

    private Map<String, Object> scopeView(DataScopeView scope) {
        Map<String, Object> view = new LinkedHashMap<>();
        if (scope == null) {
            view.put("type", "ALL");
            view.put("org_ids", List.of());
            view.put("description", "全部数据");
            return view;
        }
        view.put("type", scope.type());
        view.put("org_ids", scope.orgIds() == null ? List.of() : scope.orgIds());
        view.put("description", StringUtils.hasText(scope.description())
                ? scope.description() : defaultScopeDescription(scope.type()));
        return view;
    }

    private String defaultScopeDescription(String type) {
        return switch (type == null ? "ALL" : type) {
            case "REGION" -> "大区数据范围";
            case "CITY" -> "城市数据范围";
            case "STORE" -> "门店数据范围";
            case "SELF" -> "本人数据范围";
            default -> "全部数据";
        };
    }

    private String resolveSort(String sort) {
        if (!StringUtils.hasText(sort)) {
            return "s.updated_at desc";
        }
        String[] parts = sort.split(",");
        String field = parts[0].trim();
        String column = SORT_COLUMNS.get(field);
        if (column == null) {
            throw invalid("sort", "排序字段不在白名单内");
        }
        String direction = parts.length > 1 ? parts[1].trim().toLowerCase() : "asc";
        if (!Set.of("asc", "desc").contains(direction)) {
            throw invalid("sort", "排序方向仅允许 asc / desc");
        }
        return "s." + column + " " + direction;
    }

    private long parseLong(String value, String field) {
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException e) {
            throw invalid(field, "须为数字 ID");
        }
    }

    private BizException invalid(String field, String reason) {
        return new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                Map.of("field_errors", List.of(new FieldErrorItem(field, reason))));
    }
}
