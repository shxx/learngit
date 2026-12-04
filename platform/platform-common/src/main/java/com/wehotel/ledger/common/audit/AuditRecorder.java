package com.wehotel.ledger.common.audit;

import java.util.List;

/**
 * 审计写入端口。实现必须只做 INSERT（append-only），且与业务变更处于同一事务。
 */
public interface AuditRecorder {

    void record(AuditEntry entry);

    void recordFieldChanges(String bizType, String bizId, String storeCode, String sourceRef,
                            List<FieldChange> changes);

    void recordPermissionDenied(String target, String detail);
}
