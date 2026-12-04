-- V3 台账 / 生命周期 / 变更审批 / 附件骨架表（M2 起由各模块填充，M1 仅建表占位）
CREATE TABLE license (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    store_code    VARCHAR(32)  NOT NULL,
    license_type  VARCHAR(64)  NOT NULL,
    license_no    VARCHAR(64)  NULL,
    validity_mode VARCHAR(16)  NOT NULL DEFAULT 'FIXED',
    valid_from    DATE         NULL,
    valid_to      DATE         NULL,
    status        VARCHAR(16)  NOT NULL DEFAULT 'VALID',
    active_flag   INT          NULL,
    created_at    DATETIME(6)  NOT NULL,
    updated_at    DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_license_active (store_code, license_type, active_flag),
    KEY idx_license_store (store_code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE contract (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    store_code     VARCHAR(32)  NOT NULL,
    contract_no    VARCHAR(64)  NOT NULL,
    contract_type  VARCHAR(32)  NULL,
    start_date     DATE         NULL,
    end_date       DATE         NULL,
    status         VARCHAR(16)  NOT NULL DEFAULT 'ACTIVE',
    overlap_remark VARCHAR(255) NULL,
    version        INT          NOT NULL DEFAULT 1,
    created_at     DATETIME(6)  NOT NULL,
    updated_at     DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_contract_no (contract_no),
    KEY idx_contract_store (store_code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE contract_escalation (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    contract_id  BIGINT        NOT NULL,
    period       VARCHAR(32)   NULL,
    mode         VARCHAR(16)   NULL,
    base_amount  DECIMAL(14,2) NULL,
    first_amount DECIMAL(14,2) NULL,
    PRIMARY KEY (id),
    KEY idx_escalation_contract (contract_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE lifecycle_event (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    store_code     VARCHAR(32)  NOT NULL,
    type           VARCHAR(32)  NOT NULL,
    from_status    VARCHAR(16)  NULL,
    to_status      VARCHAR(16)  NULL,
    content        VARCHAR(512) NULL,
    operator_name  VARCHAR(64)  NULL,
    effective_date DATE         NULL,
    occurred_at    DATETIME(6)  NOT NULL,
    source_ref     VARCHAR(64)  NULL,
    PRIMARY KEY (id),
    KEY idx_lifecycle_store (store_code, occurred_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE change_request (
    id                BIGINT       NOT NULL AUTO_INCREMENT,
    store_code        VARCHAR(32)  NOT NULL,
    type              VARCHAR(32)  NOT NULL,
    field_set         VARCHAR(32)  NOT NULL,
    status            VARCHAR(16)  NOT NULL,
    base_version      INT          NOT NULL,
    approver_snapshot TEXT         NULL,
    lock_flag         INT          NULL,
    created_by        VARCHAR(64)  NULL,
    created_at        DATETIME(6)  NOT NULL,
    updated_at        DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_change_lock (store_code, field_set, lock_flag),
    KEY idx_change_store (store_code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE change_item (
    id           BIGINT      NOT NULL AUTO_INCREMENT,
    request_id   BIGINT      NOT NULL,
    field_key    VARCHAR(64) NOT NULL,
    before_value TEXT        NULL,
    after_value  TEXT        NULL,
    base_version INT         NOT NULL,
    PRIMARY KEY (id),
    KEY idx_change_item_request (request_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE attachment (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    biz_type   VARCHAR(32)  NOT NULL,
    biz_id     VARCHAR(64)  NOT NULL,
    oss_key    VARCHAR(255) NOT NULL,
    file_name  VARCHAR(255) NULL,
    file_size  BIGINT       NULL,
    checksum   VARCHAR(64)  NULL,
    status     VARCHAR(16)  NOT NULL DEFAULT 'READY',
    created_at DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_attachment_biz (biz_type, biz_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
