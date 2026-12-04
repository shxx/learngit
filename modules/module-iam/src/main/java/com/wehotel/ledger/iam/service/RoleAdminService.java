package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.error.FieldErrorItem;
import com.wehotel.ledger.iam.entity.FieldPermission;
import com.wehotel.ledger.iam.entity.Permission;
import com.wehotel.ledger.iam.entity.Role;
import com.wehotel.ledger.iam.entity.RolePermission;
import com.wehotel.ledger.iam.entity.RoleScopeOrg;
import com.wehotel.ledger.iam.repository.FieldPermissionRepository;
import com.wehotel.ledger.iam.repository.PermissionRepository;
import com.wehotel.ledger.iam.repository.RolePermissionRepository;
import com.wehotel.ledger.iam.repository.RoleRepository;
import com.wehotel.ledger.iam.repository.RoleScopeOrgRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * 1.12~1.14 角色管理（契约三件套）。角色代码由系统生成（契约角色代码为建议命名，评审冻结前自动生成）。
 */
@Service
public class RoleAdminService {

    private static final Set<String> SCOPE_TYPES = Set.of("ALL", "REGION", "CITY", "STORE", "SELF");
    private static final Set<String> FIELD_LEVELS = Set.of("FULL", "MASKED", "HIDDEN");

    public record RoleView(String id, String code, String name, String dataScopeType,
                           List<String> orgIds, List<String> functionPermissions,
                           Map<String, String> fieldPermissions) {
    }

    public record RoleUpsert(String name, String dataScopeType, List<Long> orgIds,
                             List<String> functionPermissions, Map<String, String> fieldPermissions) {
    }

    private final RoleRepository roleRepository;
    private final RoleScopeOrgRepository roleScopeOrgRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final FieldPermissionRepository fieldPermissionRepository;
    private final PermissionRepository permissionRepository;
    private final AuditRecorder auditRecorder;

    public RoleAdminService(RoleRepository roleRepository,
                            RoleScopeOrgRepository roleScopeOrgRepository,
                            RolePermissionRepository rolePermissionRepository,
                            FieldPermissionRepository fieldPermissionRepository,
                            PermissionRepository permissionRepository,
                            AuditRecorder auditRecorder) {
        this.roleRepository = roleRepository;
        this.roleScopeOrgRepository = roleScopeOrgRepository;
        this.rolePermissionRepository = rolePermissionRepository;
        this.fieldPermissionRepository = fieldPermissionRepository;
        this.permissionRepository = permissionRepository;
        this.auditRecorder = auditRecorder;
    }

    public List<RoleView> list() {
        List<Role> roles = roleRepository.findAllByOrderByIdAsc();
        if (roles.isEmpty()) {
            return List.of();
        }
        List<Long> roleIds = roles.stream().map(Role::getId).toList();
        Map<Long, List<Long>> scopes = roleScopeOrgRepository.findByRoleIdIn(roleIds).stream()
                .collect(Collectors.groupingBy(RoleScopeOrg::getRoleId,
                        Collectors.mapping(RoleScopeOrg::getOrgId, Collectors.toList())));
        Map<Long, List<Long>> permissionIds = rolePermissionRepository.findByRoleIdIn(roleIds).stream()
                .collect(Collectors.groupingBy(RolePermission::getRoleId,
                        Collectors.mapping(RolePermission::getPermissionId, Collectors.toList())));
        Map<Long, String> codeById = permissionRepository.findAllById(
                        permissionIds.values().stream().flatMap(List::stream).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Permission::getId, Permission::getCode));
        Map<Long, Map<String, String>> fields = new LinkedHashMap<>();
        for (FieldPermission fp : fieldPermissionRepository.findByRoleIdIn(roleIds)) {
            fields.computeIfAbsent(fp.getRoleId(), key -> new LinkedHashMap<>())
                    .put(fp.getFieldKey(), fp.getLevel());
        }
        return roles.stream().map(role -> new RoleView(
                String.valueOf(role.getId()),
                role.getCode(),
                role.getName(),
                role.getDataScopeType(),
                scopes.getOrDefault(role.getId(), List.of()).stream().map(String::valueOf).toList(),
                permissionIds.getOrDefault(role.getId(), List.of()).stream()
                        .map(codeById::get).filter(java.util.Objects::nonNull).sorted().toList(),
                fields.getOrDefault(role.getId(), Map.of())
        )).toList();
    }

    @Transactional
    public RoleView create(RoleUpsert request) {
        if (!StringUtils.hasText(request.name())) {
            throw invalid("name", "角色名称不能为空");
        }
        if (roleRepository.existsByName(request.name().trim())) {
            throw invalid("name", "角色名称已存在");
        }
        String scopeType = validateScope(request.dataScopeType(), request.orgIds());
        Role role = new Role();
        role.setCode(generateCode());
        role.setName(request.name().trim());
        role.setDataScopeType(scopeType);
        role.setBuiltin(false);
        role.setCreatedAt(LocalDateTime.now());
        role.setUpdatedAt(LocalDateTime.now());
        roleRepository.save(role);
        applyAssociations(role, request.orgIds(), request.functionPermissions(), request.fieldPermissions());
        auditRecorder.record(AuditEntry.of("ROLE_CREATE", "ROLE", String.valueOf(role.getId()), null,
                Map.of("name", role.getName(), "data_scope_type", scopeType)));
        return findView(role.getId());
    }

    @Transactional
    public RoleView update(Long id, RoleUpsert request) {
        Role role = roleRepository.findById(id).orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
        if (StringUtils.hasText(request.name()) && !request.name().trim().equals(role.getName())) {
            if (roleRepository.existsByName(request.name().trim())) {
                throw invalid("name", "角色名称已存在");
            }
            role.setName(request.name().trim());
        }
        String scopeType = request.dataScopeType() == null
                ? role.getDataScopeType()
                : validateScope(request.dataScopeType(), request.orgIds());
        role.setDataScopeType(scopeType);
        role.setUpdatedAt(LocalDateTime.now());
        roleRepository.save(role);
        applyAssociations(role, request.orgIds(), request.functionPermissions(), request.fieldPermissions());
        auditRecorder.record(AuditEntry.of("ROLE_UPDATE", "ROLE", String.valueOf(id), null,
                Map.of("name", role.getName(), "data_scope_type", scopeType)));
        return findView(id);
    }

    private RoleView findView(Long id) {
        return list().stream().filter(view -> view.id().equals(String.valueOf(id))).findFirst()
                .orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
    }

    private void applyAssociations(Role role, List<Long> orgIds, List<String> functionPermissions,
                                   Map<String, String> fieldPermissions) {
        if (orgIds != null) {
            roleScopeOrgRepository.deleteByRoleId(role.getId());
            for (Long orgId : new HashSet<>(orgIds)) {
                RoleScopeOrg link = new RoleScopeOrg();
                link.setRoleId(role.getId());
                link.setOrgId(orgId);
                roleScopeOrgRepository.save(link);
            }
        }
        if (functionPermissions != null) {
            List<Permission> permissions = new ArrayList<>();
            List<String> unknown = new ArrayList<>();
            for (String code : new HashSet<>(functionPermissions)) {
                permissionRepository.findByCode(code).ifPresentOrElse(permissions::add, () -> unknown.add(code));
            }
            if (!unknown.isEmpty()) {
                throw invalid("function_permissions", "未知功能权限码: " + String.join(",", unknown));
            }
            rolePermissionRepository.deleteByRoleId(role.getId());
            for (Permission permission : permissions) {
                RolePermission link = new RolePermission();
                link.setRoleId(role.getId());
                link.setPermissionId(permission.getId());
                rolePermissionRepository.save(link);
            }
        }
        if (fieldPermissions != null) {
            for (Map.Entry<String, String> entry : fieldPermissions.entrySet()) {
                if (!FIELD_LEVELS.contains(entry.getValue())) {
                    throw invalid("field_permissions", "字段 " + entry.getKey() + " 的授权级别非法");
                }
            }
            fieldPermissionRepository.deleteByRoleId(role.getId());
            for (Map.Entry<String, String> entry : fieldPermissions.entrySet()) {
                FieldPermission fp = new FieldPermission();
                fp.setRoleId(role.getId());
                fp.setFieldKey(entry.getKey());
                fp.setLevel(entry.getValue());
                fieldPermissionRepository.save(fp);
            }
        }
    }

    private String validateScope(String scopeType, List<Long> orgIds) {
        String value = StringUtils.hasText(scopeType) ? scopeType : "SELF";
        if (!SCOPE_TYPES.contains(value)) {
            throw invalid("data_scope_type", "数据范围仅允许 ALL / REGION / CITY / STORE / SELF");
        }
        if (("REGION".equals(value) || "CITY".equals(value))
                && (orgIds == null || orgIds.isEmpty())) {
            throw invalid("org_ids", "数据范围为 REGION / CITY 时必须指定授权组织");
        }
        return value;
    }

    private String generateCode() {
        for (int i = 0; i < 5; i++) {
            String code = "ROLE_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            if (roleRepository.findByCode(code).isEmpty()) {
                return code;
            }
        }
        throw new BizException(ErrorCode.SYSTEM_ERROR);
    }

    private BizException invalid(String field, String reason) {
        return new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                Map.of("field_errors", List.of(new FieldErrorItem(field, reason))));
    }
}
