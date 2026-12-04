package com.wehotel.ledger.masterdata.repository;

import com.wehotel.ledger.masterdata.entity.StoreTag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StoreTagRepository extends JpaRepository<StoreTag, Long> {

    List<StoreTag> findByStoreCodeAndActiveFlagOrderBySinceDesc(String storeCode, int activeFlag);
}
