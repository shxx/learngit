-- V5 两段式导入 / 历史迁移 / 对账差异骨架表（M3 落地）
CREATE TABLE import_batch (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    batch_no     VARCHAR(64)  NOT NULL,
    source       VARCHAR(32)  NULL,
    import_type  VARCHAR(32)  NOT NULL,
    status       VARCHAR(16)  NOT NULL,
    total_rows   INT          NOT NULL DEFAULT 0,
    failed_rows  INT          NOT NULL DEFAULT 0,
    uploaded_by  VARCHAR(64)  NULL,
    created_at   DATETIME(6)  NOT NULL,
    updated_at   DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_import_batch_no (batch_no)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE migration_adjudication (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    batch_id      BIGINT      NOT NULL,
    source_system VARCHAR(64) NULL,
    adjudicator_1 VARCHAR(64) NULL,
    adjudicator_2 VARCHAR(64) NULL,
    status        VARCHAR(16) NOT NULL,
    created_at    DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_migration_batch (batch_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE recon_snapshot (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    batch_no     VARCHAR(64)  NOT NULL,
    payload_json JSON         NULL,
    created_at   DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_recon_batch (batch_no)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE recon_diff (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    snapshot_id  BIGINT       NULL,
    store_code   VARCHAR(32)  NULL,
    diff_type    VARCHAR(32)  NOT NULL,
    detail_json  JSON         NULL,
    status       VARCHAR(16)  NOT NULL DEFAULT 'OPEN',
    created_at   DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_recon_diff_store (store_code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE dispute_ticket (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    diff_id    BIGINT       NOT NULL,
    status     VARCHAR(16)  NOT NULL DEFAULT 'OPEN',
    remark     VARCHAR(512) NULL,
    created_at DATETIME(6)  NOT NULL,
    updated_at DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_dispute_diff (diff_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
