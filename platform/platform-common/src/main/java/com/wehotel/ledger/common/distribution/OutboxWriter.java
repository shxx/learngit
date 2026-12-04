package com.wehotel.ledger.common.distribution;

import java.util.Map;

/**
 * 事务性 Outbox 写入端口（架构 §7.5）。必须与业务变更同事务调用。
 */
public interface OutboxWriter {

    void write(String storeCode, long storeVersion, String eventType, Map<String, Object> payload);
}
