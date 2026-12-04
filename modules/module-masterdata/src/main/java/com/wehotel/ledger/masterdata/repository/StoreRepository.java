package com.wehotel.ledger.masterdata.repository;

import com.wehotel.ledger.masterdata.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StoreRepository extends JpaRepository<Store, Long> {

    Optional<Store> findByCodeAndDeletedFlag(String code, int deletedFlag);

    Optional<Store> findByCode(String code);

    boolean existsByCode(String code);

    Optional<Store> findByDupKey(String dupKey);

    List<Store> findByBrandCodeAndDeletedFlagAndDraftFalse(String brandCode, int deletedFlag);

    long countByRegionOrgIdAndDeletedFlag(Long regionOrgId, int deletedFlag);

    long countByCityOrgIdAndDeletedFlag(Long cityOrgId, int deletedFlag);
}
