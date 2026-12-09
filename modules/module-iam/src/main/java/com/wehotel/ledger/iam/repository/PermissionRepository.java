package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.Permission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface PermissionRepository extends JpaRepository<Permission, Long> {

    Optional<Permission> findByCode(String code);

    List<Permission> findAllByOrderByIdAsc();

    @Query(value = """
            select distinct p.code from permission p
            join role_permission rp on rp.permission_id = p.id
            join account_role ar on ar.role_id = rp.role_id
            where ar.account_id = :accountId
            """, nativeQuery = true)
    List<String> findCodesByAccountId(Long accountId);

    /**
     * 账号可见的菜单路由（route_path 非空且 perm_type=MENU）。
     * 当前种子数据 perm_type 均为 API 且 route_path 为空，故返回空集 → 空权限态。
     */
    @Query(value = """
            select distinct p.route_path from permission p
            join role_permission rp on rp.permission_id = p.id
            join account_role ar on ar.role_id = rp.role_id
            where ar.account_id = :accountId
              and p.route_path is not null and p.route_path <> ''
              and p.perm_type = 'MENU'
            order by p.route_path
            """, nativeQuery = true)
    List<String> findRoutePathsByAccountId(Long accountId);
}
