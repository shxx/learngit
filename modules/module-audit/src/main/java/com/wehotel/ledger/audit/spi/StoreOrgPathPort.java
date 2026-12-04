package com.wehotel.ledger.audit.spi;

/**
 * 门店组织路径查询端口，由 store-masterdata 实现，供审计模块做数据范围校验而不直接访问门店表。
 */
public interface StoreOrgPathPort {

    String orgPathOf(String storeCode);
}
