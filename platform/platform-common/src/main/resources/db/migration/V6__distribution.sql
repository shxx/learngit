-- V6 open-api 接入应用 / 调用日志 / 死信（架构 §5.2）
CREATE TABLE api_app (
    id                BIGINT       NOT NULL AUTO_INCREMENT,
    client_id         VARCHAR(64)  NOT NULL,
    secret_cipher     VARCHAR(512) NOT NULL,
    status            VARCHAR(16)  NOT NULL DEFAULT 'ACTIVE',
    authorized_stores TEXT         NULL,
    authorized_fields TEXT         NULL,
    subscribed_events TEXT         NULL,
    webhook_url       VARCHAR(255) NULL,
    created_at        DATETIME(6)  NOT NULL,
    updated_at        DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_api_app_client (client_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE api_call_log (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    client_id   VARCHAR(64)  NULL,
    method      VARCHAR(8)   NULL,
    path        VARCHAR(255) NULL,
    http_status INT          NULL,
    result_code INT          NULL,
    elapsed_ms  BIGINT       NULL,
    ip          VARCHAR(64)  NULL,
    created_at  DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_call_log_client (client_id, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE dead_letter (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    client_id   VARCHAR(64)  NULL,
    event_id    VARCHAR(36)  NULL,
    event_type  VARCHAR(64)  NULL,
    payload_json JSON        NULL,
    fail_reason VARCHAR(255) NULL,
    attempts    INT          NOT NULL DEFAULT 0,
    created_at  DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_dead_letter_client (client_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
