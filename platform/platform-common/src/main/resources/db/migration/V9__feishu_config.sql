-- V9 HOTE-14 方案B：飞书配置落库（DB 成为唯一配置源）。
-- 仅 DDL + 权限种子，绝不 INSERT 任何凭据（secret 由管理 API 经 SensitiveDataCodec 加密后写入）。

CREATE TABLE feishu_config (
    id                BIGINT       NOT NULL AUTO_INCREMENT,   -- 即配置版本号
    app_id            VARCHAR(64)  NOT NULL,
    app_secret_cipher VARCHAR(512) NOT NULL,                  -- AES-GCM 密文（格式见 SensitiveDataCodec），对齐 api_app
    redirect_uri      VARCHAR(255) NOT NULL,
    enabled           TINYINT(1)   NOT NULL DEFAULT 0,
    created_at        DATETIME(6)  NOT NULL,
    updated_at        DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_feishu_config_enabled (enabled)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- 管理权限：仅授 HQ_ADMIN(role_id=1)，其他角色 GET/PUT 返回 40301。
INSERT INTO permission (id, code, name, perm_type, route_path, http_method)
VALUES (16, 'iam:feishu-config:manage', '飞书配置管理', 'API', '/v1/iam/feishu-config', 'PUT')
ON DUPLICATE KEY UPDATE code = code;

INSERT INTO role_permission (role_id, permission_id)
VALUES (1, 16)
ON DUPLICATE KEY UPDATE role_id = role_id;
