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
}
