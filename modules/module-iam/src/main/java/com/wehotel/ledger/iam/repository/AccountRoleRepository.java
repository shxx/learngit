package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.AccountRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccountRoleRepository extends JpaRepository<AccountRole, AccountRole.Key> {

    List<AccountRole> findByAccountId(Long accountId);

    void deleteByAccountId(Long accountId);

    long countByRoleId(Long roleId);
}
