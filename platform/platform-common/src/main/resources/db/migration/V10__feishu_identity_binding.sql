-- V10 HOTE-17 飞书身份绑定管理：新增权限码并授予 HQ_ADMIN(role_id=1)。
-- 仅 DDL + 权限种子，不写任何飞书身份数据（绑定由管理 API 写入）。

INSERT INTO permission (id, code, name, perm_type, route_path, http_method)
VALUES (17, 'iam:feishu-identity:manage', '飞书身份绑定管理', 'API', '/v1/iam/accounts/{id}/feishu-identity', 'PUT')
ON DUPLICATE KEY UPDATE code = code;

INSERT INTO role_permission (role_id, permission_id)
VALUES (1, 17)
ON DUPLICATE KEY UPDATE role_id = role_id;
