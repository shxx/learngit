package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.iam.repository.AccountRepository;
import com.wehotel.ledger.iam.repository.FieldPermissionRepository;
import com.wehotel.ledger.iam.repository.OrgNodeRepository;
import com.wehotel.ledger.iam.repository.PermissionRepository;
import com.wehotel.ledger.iam.repository.RoleRepository;
import com.wehotel.ledger.iam.repository.RoleScopeOrgRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * V10 菜单种子数据与前端路由名的契约约束：
 * PermissionService.deriveRouteName 取 route_path 末段作为 routes[].name，
 * 必须与前端 router/index.ts 的 name 一致，否则路由守卫 hasRoute(name) 拒绝访问。
 */
class PermissionRouteNameTest {

    private final PermissionRepository permissionRepository = mock(PermissionRepository.class);
    private final PermissionService service = new PermissionService(
            mock(AccountRepository.class),
            mock(RoleRepository.class),
            permissionRepository,
            mock(FieldPermissionRepository.class),
            mock(RoleScopeOrgRepository.class),
            mock(OrgNodeRepository.class));

    @Test
    void menuSeedPathsProduceFrontendRouteNames() {
        List<String> paths = List.of(
                "/dashboard", "/store-list", "/store-detail", "/license-list", "/contract-list",
                "/approval-box", "/import-batch", "/integration-manage", "/migration-manage",
                "/org-manage", "/dict-manage", "/account-manage", "/audit-log");
        when(permissionRepository.findRoutePathsByAccountId(1L)).thenReturn(paths);

        List<Map<String, Object>> routes = service.buildRoutes(1L);

        assertThat(routes).extracting(r -> r.get("name")).containsExactlyElementsOf(List.of(
                "dashboard", "store-list", "store-detail", "license-list", "contract-list",
                "approval-box", "import-batch", "integration-manage", "migration-manage",
                "org-manage", "dict-manage", "account-manage", "audit-log"));
    }

    @Test
    void emptyMenuPermissionsReturnEmptyRoutes() {
        when(permissionRepository.findRoutePathsByAccountId(2L)).thenReturn(List.of());
        assertThat(service.buildRoutes(2L)).isEmpty();
    }
}
