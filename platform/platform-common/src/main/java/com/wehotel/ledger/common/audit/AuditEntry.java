package com.wehotel.ledger.common.audit;

import java.util.Map;

public record AuditEntry(
        String actionType,
        String bizType,
        String bizId,
        String storeCode,
        String result,
        String sourceRef,
        Map<String, Object> detail) {

    public static AuditEntry of(String actionType, String bizType, String bizId, String storeCode,
                                Map<String, Object> detail) {
        return new AuditEntry(actionType, bizType, bizId, storeCode, "SUCCESS", null, detail);
    }
}
