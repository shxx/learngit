package com.wehotel.ledger.masterdata.spi;

import com.wehotel.ledger.iam.spi.OrgNodeUsagePort;
import com.wehotel.ledger.masterdata.repository.StoreRepository;
import org.springframework.stereotype.Component;

/**
 * 组织删除引用检查：统计挂在该组织节点下的门店数（region 或 city 归属）。
 */
@Component
public class MasterdataOrgNodeUsagePort implements OrgNodeUsagePort {

    private final StoreRepository storeRepository;

    public MasterdataOrgNodeUsagePort(StoreRepository storeRepository) {
        this.storeRepository = storeRepository;
    }

    @Override
    public long countStoresByOrg(Long orgId) {
        return storeRepository.countByRegionOrgIdAndDeletedFlag(orgId, 0)
                + storeRepository.countByCityOrgIdAndDeletedFlag(orgId, 0);
    }
}
