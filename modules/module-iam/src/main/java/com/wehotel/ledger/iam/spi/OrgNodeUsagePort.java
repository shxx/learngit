package com.wehotel.ledger.iam.spi;

/**
 * 组织删除前的引用检查端口，由持有门店聚合的模块实现（避免 iam 跨模块访问门店表）。
 */
public interface OrgNodeUsagePort {

    long countStoresByOrg(Long orgId);
}
