package com.wehotel.ledger.masterdata.spi;

import com.wehotel.ledger.audit.spi.StoreOrgPathPort;
import com.wehotel.ledger.masterdata.entity.Store;
import com.wehotel.ledger.masterdata.repository.StoreRepository;
import org.springframework.stereotype.Component;

/**
 * 审计模块数据范围校验所需：按门店主编码查组织路径，避免 audit 直接访问门店表。
 */
@Component
public class MasterdataStoreOrgPathPort implements StoreOrgPathPort {

    private final StoreRepository storeRepository;

    public MasterdataStoreOrgPathPort(StoreRepository storeRepository) {
        this.storeRepository = storeRepository;
    }

    @Override
    public String orgPathOf(String storeCode) {
        return storeRepository.findByCodeAndDeletedFlag(storeCode, 0)
                .map(Store::getOrgPath)
                .orElse(null);
    }
}
