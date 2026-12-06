-- V8 HOTE-14 飞书三方登录：OAuth state（服务端一次性消费）+ 外部身份绑定 + 默认只读角色
-- 不改既有表结构：account.source 为 VARCHAR，直接新增 'FEISHU' 枚举值。

CREATE TABLE oauth_state (
    state        VARCHAR(64)  NOT NULL,            -- 128bit 随机 hex
    redirect_url VARCHAR(256) NULL,                -- 登录成功后回跳的本站相对路径
    expires_at   DATETIME(6)  NOT NULL,
    consumed     TINYINT(1)   NOT NULL DEFAULT 0,
    created_at   DATETIME(6)  NOT NULL,
    PRIMARY KEY (state),
    KEY idx_oauth_state_expires (expires_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE account_external_identity (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    account_id  BIGINT       NOT NULL,
    provider    VARCHAR(16)  NOT NULL,             -- 'FEISHU'
    external_id VARCHAR(128) NOT NULL,             -- union_id
    bound_at    DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_ext_identity (provider, external_id),
    UNIQUE KEY uk_ext_account (provider, account_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- 飞书默认角色：仅工作台查看，SELF 数据范围，无台账写权限。
-- 业务角色由管理员在既有角色管理界面授予（F-08 P1）。
INSERT INTO role (id, code, name, data_scope_type, builtin, created_at, updated_at)
VALUES (7, 'feishu_default', '飞书用户默认角色', 'SELF', 1, NOW(6), NOW(6))
ON DUPLICATE KEY UPDATE code = code;

-- 工作台查看权限码：V7 种子未含该权限，前端路由以 dashboard:view 作为守卫，此处补齐。
INSERT INTO permission (id, code, name, perm_type, route_path, http_method)
VALUES (15, 'dashboard:view', '工作台查看', 'API', '/dashboard', 'GET')
ON DUPLICATE KEY UPDATE code = code;

INSERT INTO role_permission (role_id, permission_id)
VALUES (7, 15)
ON DUPLICATE KEY UPDATE role_id = role_id;
