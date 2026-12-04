package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.RoleScopeOrg;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface RoleScopeOrgRepository extends JpaRepository<RoleScopeOrg, RoleScopeOrg.Key> {

    List<RoleScopeOrg> findByRoleId(Long roleId);

    List<RoleScopeOrg> findByRoleIdIn(Collection<Long> roleIds);

    void deleteByRoleId(Long roleId);
}
