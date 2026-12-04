-- V4 审计（append-only）/ 字段快照 / 事务性 Outbox（架构 §5.2 / §7.5）
-- 注：按月分区与逐条哈希链需 DBA 按运维方案维护，M1 先建普通表 + 时间索引。
CREATE TABLE audit_log (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    created_at    DATETIME(6)  NOT NULL,
    trace_id      VARCHAR(64)  NULL,
    action_type   VARCHAR(64)  NOT NULL,
    biz_type      VARCHAR(32)  NULL,
    biz_id        VARCHAR(64)  NULL,
    store_code    VARCHAR(32)  NULL,
    result        VARCHAR(16)  NOT NULL DEFAULT 'SUCCESS',
    source_ref    VARCHAR(128) NULL,
    detail_json   JSON         NULL,
    operator_id   BIGINT       NULL,
    operator_name VARCHAR(64)  NULL,
    ip            VARCHAR(64)  NULL,
    PRIMARY KEY (id),
    KEY idx_audit_created (created_at),
    KEY idx_audit_store (store_code, created_at),
    KEY idx_audit_action (action_type)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE field_snapshot (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    created_at    DATETIME(6) NOT NULL,
    biz_type      VARCHAR(32) NOT NULL,
    biz_id        VARCHAR(64) NOT NULL,
    store_code    VARCHAR(32) NULL,
    source_ref    VARCHAR(128) NULL,
    field_key     VARCHAR(64) NOT NULL,
    before_value  TEXT        NULL,
    after_value   TEXT        NULL,
    operator_id   BIGINT      NULL,
    operator_name VARCHAR(64) NULL,
    ip            VARCHAR(64) NULL,
    PRIMARY KEY (id),
    KEY idx_snapshot_store (store_code, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE outbox_event (
    event_id      VARCHAR(36)  NOT NULL,
    store_code    VARCHAR(32)  NOT NULL,
    store_version INT          NOT NULL,
    event_type    VARCHAR(64)  NOT NULL,
    payload_json  JSON         NOT NULL,
    status        VARCHAR(16)  NOT NULL DEFAULT 'PENDING',
    retry_count   INT          NOT NULL DEFAULT 0,
    next_retry_at DATETIME(6)  NOT NULL,
    created_at    DATETIME(6)  NOT NULL,
    PRIMARY KEY (event_id),
    UNIQUE KEY uk_outbox_idem (store_code, store_version, event_type),
    KEY idx_outbox_status (status, next_retry_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
