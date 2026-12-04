package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.FieldPermission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface FieldPermissionRepository extends JpaRepository<FieldPermission, Long> {

    List<FieldPermission> findByRoleId(Long roleId);

    List<FieldPermission> findByRoleIdIn(Collection<Long> roleIds);

    void deleteByRoleId(Long roleId);
}
