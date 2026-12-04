-- V1 认证鉴权 / 组织树（架构 §5.2 org_node / account / role）
CREATE TABLE org_node (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    code        VARCHAR(32)  NOT NULL,
    name        VARCHAR(64)  NOT NULL,
    node_level  INT          NOT NULL,
    parent_id   BIGINT       NULL,
    path        VARCHAR(512) NOT NULL,
    store_code  VARCHAR(32)  NULL,
    status      VARCHAR(16)  NOT NULL DEFAULT 'ACTIVE',
    sort_no     INT          NOT NULL DEFAULT 0,
    source      VARCHAR(16)  NOT NULL DEFAULT 'LOCAL',
    created_at  DATETIME(6)  NOT NULL,
    updated_at  DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_org_code (code),
    KEY idx_org_parent (parent_id),
    KEY idx_org_path (path)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE account (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    account          VARCHAR(64)  NOT NULL,
    name             VARCHAR(64)  NOT NULL,
    domain           VARCHAR(16)  NOT NULL DEFAULT 'INTERNAL',
    password_hash    VARCHAR(100) NULL,
    status           VARCHAR(16)  NOT NULL DEFAULT 'ACTIVE',
    source           VARCHAR(16)  NOT NULL DEFAULT 'LOCAL',
    org_id           BIGINT       NULL,
    store_code       VARCHAR(32)  NULL,
    phone            VARCHAR(32)  NULL,
    mfa_required     TINYINT(1)   NOT NULL DEFAULT 1,
    mfa_secret       VARCHAR(64)  NULL,
    account_expire_at DATETIME(6) NULL,
    last_login_at    DATETIME(6)  NULL,
    created_at       DATETIME(6)  NOT NULL,
    updated_at       DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_account (account),
    KEY idx_account_org (org_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE role (
    id               BIGINT      NOT NULL AUTO_INCREMENT,
    code             VARCHAR(32) NOT NULL,
    name             VARCHAR(64) NOT NULL,
    data_scope_type  VARCHAR(16) NOT NULL DEFAULT 'SELF',
    builtin          TINYINT(1)  NOT NULL DEFAULT 0,
    created_at       DATETIME(6) NOT NULL,
    updated_at       DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_role_code (code),
    UNIQUE KEY uk_role_name (name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE permission (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    code        VARCHAR(64) NOT NULL,
    name        VARCHAR(64) NOT NULL,
    perm_type   VARCHAR(16) NOT NULL,
    route_path  VARCHAR(128) NULL,
    http_method VARCHAR(16)  NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_permission_code (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE account_role (
    account_id BIGINT      NOT NULL,
    role_id    BIGINT      NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (account_id, role_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE role_permission (
    role_id       BIGINT NOT NULL,
    permission_id BIGINT NOT NULL,
    PRIMARY KEY (role_id, permission_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE role_scope_org (
    role_id BIGINT NOT NULL,
    org_id  BIGINT NOT NULL,
    PRIMARY KEY (role_id, org_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE field_permission (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    role_id    BIGINT      NOT NULL,
    field_key  VARCHAR(64) NOT NULL,
    perm_level VARCHAR(16) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_field_permission (role_id, field_key)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE login_token_ticket (
    jti        VARCHAR(36) NOT NULL,
    account_id BIGINT      NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    consumed   TINYINT(1)  NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (jti),
    KEY idx_login_ticket_account (account_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE revoked_token (
    jti        VARCHAR(36) NOT NULL,
    account_id BIGINT      NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (jti),
    KEY idx_revoked_account (account_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
