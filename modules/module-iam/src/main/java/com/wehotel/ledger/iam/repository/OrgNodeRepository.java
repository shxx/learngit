package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.OrgNode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrgNodeRepository extends JpaRepository<OrgNode, Long> {

    Optional<OrgNode> findByCode(String code);

    List<OrgNode> findByParentIdOrderBySortNoAscIdAsc(Long parentId);

    List<OrgNode> findAllByOrderByLevelAscSortNoAscIdAsc();

    List<OrgNode> findByPathStartingWith(String pathPrefix);

    boolean existsByParentId(Long parentId);
}
