package com.wehotel.ledger.masterdata.repository;

import com.wehotel.ledger.masterdata.entity.StoreExtMapping;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StoreExtMappingRepository extends JpaRepository<StoreExtMapping, Long> {

    List<StoreExtMapping> findByStoreCodeAndActiveFlagOrderByIdAsc(String storeCode, Integer activeFlag);

    Optional<StoreExtMapping> findByIdAndActiveFlag(Long id, Integer activeFlag);

    Optional<StoreExtMapping> findBySystemCodeAndExtCodeAndActiveFlag(String systemCode, String extCode,
                                                                     Integer activeFlag);
}
