-- V2 门店主数据 / 字典 / 外部编码映射 / 幂等（架构 §5.2）
CREATE TABLE store (
    id                 BIGINT        NOT NULL AUTO_INCREMENT,
    code               VARCHAR(32)   NULL,
    name               VARCHAR(128)  NOT NULL,
    former_names       TEXT          NULL,
    brand_code         VARCHAR(64)   NULL,
    business_mode      VARCHAR(16)   NULL,
    region_org_id      BIGINT        NULL,
    city_org_id        BIGINT        NULL,
    org_path           VARCHAR(512)  NULL,
    management_company VARCHAR(128)  NULL,
    province           VARCHAR(32)   NULL,
    city               VARCHAR(32)   NULL,
    district           VARCHAR(32)   NULL,
    address            VARCHAR(255)  NULL,
    longitude          DECIMAL(11,7) NULL,
    latitude           DECIMAL(11,7) NULL,
    business_area      VARCHAR(64)   NULL,
    building_area      DECIMAL(12,2) NULL,
    room_count         INT           NULL,
    meeting_room_count INT           NULL,
    parking_count      INT           NULL,
    opening_date       DATE          NULL,
    star_level         VARCHAR(32)   NULL,
    customer_segment   VARCHAR(64)   NULL,
    listing_date       DATE          NULL,
    manager_name       VARCHAR(64)   NULL,
    manager_phone      VARCHAR(512)  NULL,
    owner_name         VARCHAR(128)  NULL,
    owner_phone        VARCHAR(512)  NULL,
    owner_id_no        VARCHAR(512)  NULL,
    bank_account       VARCHAR(512)  NULL,
    license_no         VARCHAR(64)   NULL,
    credit_code        VARCHAR(32)   NULL,
    status             VARCHAR(16)   NOT NULL DEFAULT 'PREPARING',
    version            INT           NOT NULL DEFAULT 1,
    draft              TINYINT(1)    NOT NULL DEFAULT 0,
    dup_key            VARCHAR(128)  NULL,
    deleted_flag       INT           NOT NULL DEFAULT 0,
    created_by         VARCHAR(64)   NULL,
    created_at         DATETIME(6)   NOT NULL,
    updated_at         DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_store_code (code),
    UNIQUE KEY uk_store_dup (dup_key),
    KEY idx_store_region (region_org_id),
    KEY idx_store_city (city_org_id),
    KEY idx_store_brand (brand_code),
    KEY idx_store_status (status),
    KEY idx_store_deleted (deleted_flag),
    KEY idx_store_org_path (org_path),
    KEY idx_store_updated (updated_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE store_ext_mapping (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    store_code  VARCHAR(32) NOT NULL,
    system_code VARCHAR(32) NOT NULL,
    ext_code    VARCHAR(64) NOT NULL,
    active_flag INT         NULL,
    reason      VARCHAR(255) NULL,
    created_by  VARCHAR(64) NULL,
    created_at  DATETIME(6) NOT NULL,
    updated_at  DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_mapping_active (system_code, ext_code, active_flag),
    KEY idx_mapping_store (store_code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE dict_item (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    type       VARCHAR(32)  NOT NULL,
    code       VARCHAR(64)  NOT NULL,
    name       VARCHAR(128) NOT NULL,
    sort_no    INT          NOT NULL DEFAULT 0,
    status     VARCHAR(16)  NOT NULL DEFAULT 'ENABLED',
    extra_json JSON         NULL,
    created_at DATETIME(6)  NOT NULL,
    updated_at DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_dict_type_code (type, code),
    KEY idx_dict_type (type)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE code_sequence (
    seq_name VARCHAR(32) NOT NULL,
    next_val BIGINT      NOT NULL,
    PRIMARY KEY (seq_name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE idempotency_record (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    idem_key    VARCHAR(64) NOT NULL,
    account_id  BIGINT      NOT NULL,
    endpoint    VARCHAR(64) NOT NULL,
    result_json JSON        NOT NULL,
    created_at  DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_idem_account_key (account_id, idem_key),
    KEY idx_idem_created (created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE store_tag (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    store_code VARCHAR(32)  NOT NULL,
    tag_code   VARCHAR(64)  NOT NULL,
    tag_label  VARCHAR(128) NOT NULL,
    active_flag INT         NOT NULL DEFAULT 1,
    since      DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_tag_store (store_code, active_flag)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
