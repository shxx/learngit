package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.security.DataScopeView;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.iam.entity.Account;
import com.wehotel.ledger.iam.entity.FieldPermission;
import com.wehotel.ledger.iam.entity.OrgNode;
import com.wehotel.ledger.iam.entity.Role;
import com.wehotel.ledger.iam.entity.RoleScopeOrg;
import com.wehotel.ledger.iam.repository.AccountRepository;
import com.wehotel.ledger.iam.repository.FieldPermissionRepository;
import com.wehotel.ledger.iam.repository.OrgNodeRepository;
import com.wehotel.ledger.iam.repository.PermissionRepository;
import com.wehotel.ledger.iam.repository.RoleRepository;
import com.wehotel.ledger.iam.repository.RoleScopeOrgRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 每请求实时评估权限：功能权限、数据范围、字段级授权（架构 §6.2）。
 * 一期不启缓存；角色变更下一次请求即生效。
 */
@Service
public class PermissionService {

    private static final Map<String, Integer> SCOPE_RANK = Map.of(
            "ALL", 5, "REGION", 4, "CITY", 3, "STORE", 2, "SELF", 1);
    private static final Map<String, Integer> FIELD_RANK = Map.of(
            "FULL", 3, "MASKED", 2, "HIDDEN", 1);

    private final AccountRepository accountRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final FieldPermissionRepository fieldPermissionRepository;
    private final RoleScopeOrgRepository roleScopeOrgRepository;
    private final OrgNodeRepository orgNodeRepository;

    public PermissionService(AccountRepository accountRepository,
                             RoleRepository roleRepository,
                             PermissionRepository permissionRepository,
                             FieldPermissionRepository fieldPermissionRepository,
                             RoleScopeOrgRepository roleScopeOrgRepository,
                             OrgNodeRepository orgNodeRepository) {
        this.accountRepository = accountRepository;
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
        this.fieldPermissionRepository = fieldPermissionRepository;
        this.roleScopeOrgRepository = roleScopeOrgRepository;
        this.orgNodeRepository = orgNodeRepository;
    }

    public UserContext buildContext(Long accountId, String ip) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new BizException(ErrorCode.UNAUTHENTICATED));
        List<Role> roles = roleRepository.findByAccountId(account.getId());
        Set<String> permissions = new HashSet<>(permissionRepository.findCodesByAccountId(account.getId()));
        Map<String, String> fieldPermissions = mergeFieldPermissions(roles);
        DataScopeView scope = buildScope(account, roles);
        OrgNode org = account.getOrgId() == null ? null
                : orgNodeRepository.findById(account.getOrgId()).orElse(null);
        return new UserContext(
                account.getId(),
                account.getName(),
                account.getDomain(),
                account.getOrgId(),
                org == null ? null : org.getPath(),
                roles.stream().map(Role::getCode).toList(),
                permissions,
                fieldPermissions,
                scope,
                ip);
    }

    private Map<String, String> mergeFieldPermissions(Collection<Role> roles) {
        if (roles.isEmpty()) {
            return Map.of();
        }
        List<Long> roleIds = roles.stream().map(Role::getId).toList();
        Map<String, String> merged = new HashMap<>();
        for (FieldPermission fp : fieldPermissionRepository.findByRoleIdIn(roleIds)) {
            merged.merge(fp.getFieldKey(), fp.getLevel(),
                    (left, right) -> FIELD_RANK.getOrDefault(right, 0) > FIELD_RANK.getOrDefault(left, 0) ? right : left);
        }
        return merged;
    }

    private DataScopeView buildScope(Account account, Collection<Role> roles) {
        if (roles.isEmpty()) {
            return new DataScopeView("SELF", List.of(), List.of(), "无角色");
        }
        String widest = roles.stream()
                .map(Role::getDataScopeType)
                .max((a, b) -> Integer.compare(SCOPE_RANK.getOrDefault(a, 0), SCOPE_RANK.getOrDefault(b, 0)))
                .orElse("SELF");
        if ("ALL".equals(widest)) {
            return new DataScopeView("ALL", List.of(), List.of(), "全局");
        }
        List<Long> roleIds = roles.stream().map(Role::getId).toList();
        Set<Long> orgIds = new HashSet<>();
        for (RoleScopeOrg scopeOrg : roleScopeOrgRepository.findByRoleIdIn(roleIds)) {
            orgIds.add(scopeOrg.getOrgId());
        }
        if ("STORE".equals(widest) && account.getOrgId() != null) {
            orgIds.add(account.getOrgId());
        }
        List<String> paths = new ArrayList<>();
        for (Long orgId : orgIds) {
            orgNodeRepository.findById(orgId).ifPresent(node -> paths.add(node.getPath()));
        }
        return new DataScopeView(widest, List.copyOf(orgIds), paths, widest + ":" + orgIds.size());
    }
}
