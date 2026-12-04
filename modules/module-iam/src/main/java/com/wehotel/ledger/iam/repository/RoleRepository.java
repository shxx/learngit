package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {

    Optional<Role> findByCode(String code);

    boolean existsByName(String name);

    List<Role> findAllByOrderByIdAsc();

    @Query(value = """
            select r.* from role r
            join account_role ar on ar.role_id = r.id
            where ar.account_id = :accountId
            order by r.id
            """, nativeQuery = true)
    List<Role> findByAccountId(Long accountId);
}
