package com.wehotel.ledger.masterdata.repository;

import com.wehotel.ledger.masterdata.entity.DictItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DictItemRepository extends JpaRepository<DictItem, Long> {

    List<DictItem> findByTypeOrderBySortNoAscIdAsc(String type);

    List<DictItem> findByTypeAndStatusOrderBySortNoAscIdAsc(String type, String status);

    Optional<DictItem> findByTypeAndCode(String type, String code);

    Optional<DictItem> findByIdAndType(Long id, String type);
}
