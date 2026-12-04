-- V7 初始化数据：组织 / 角色 / 权限 / 演示账号 / 字典
-- 演示账号密码：Admin@12345（BCrypt），MFA 密钥：JBSWY3DPEHPK3PXP（RFC 6238 示例密钥，仅限开发环境）
INSERT INTO org_node (id, code, name, node_level, parent_id, path, status, sort_no, source, created_at, updated_at)
VALUES (1, 'R_SH', '上海大区', 1, NULL, 'R_SH', 'ACTIVE', 10, 'LOCAL', NOW(6), NOW(6)),
       (2, 'C_SH', '上海', 2, 1, 'R_SH/C_SH', 'ACTIVE', 10, 'LOCAL', NOW(6), NOW(6)),
       (3, 'R_BJ', '北京大区', 1, NULL, 'R_BJ', 'ACTIVE', 20, 'LOCAL', NOW(6), NOW(6)),
       (4, 'C_BJ', '北京', 2, 3, 'R_BJ/C_BJ', 'ACTIVE', 10, 'LOCAL', NOW(6), NOW(6));

INSERT INTO role (id, code, name, data_scope_type, builtin, created_at, updated_at)
VALUES (1, 'HQ_ADMIN', '总部管理员', 'ALL', 1, NOW(6), NOW(6)),
       (2, 'REGION_OPS', '大区运营', 'REGION', 1, NOW(6), NOW(6)),
       (3, 'CITY_OPS', '城市运营', 'CITY', 1, NOW(6), NOW(6)),
       (4, 'STORE_MANAGER', '店长', 'STORE', 1, NOW(6), NOW(6)),
       (5, 'AUDITOR', '审计员', 'ALL', 1, NOW(6), NOW(6)),
       (6, 'EXT_STORE', '外部门店账号', 'STORE', 1, NOW(6), NOW(6));

INSERT INTO permission (id, code, name, perm_type)
VALUES (1, 'store:read', '门店读取', 'API'),
       (2, 'store:create', '门店建档', 'API'),
       (3, 'store:update', '门店修改', 'API'),
       (4, 'store:delete', '门店逻辑删除', 'API'),
       (5, 'mapping:read', '映射读取', 'API'),
       (6, 'mapping:manage', '映射维护', 'API'),
       (7, 'dict:read', '字典读取', 'API'),
       (8, 'dict:manage', '字典维护', 'API'),
       (9, 'org:read', '组织读取', 'API'),
       (10, 'org:manage', '组织维护', 'API'),
       (11, 'iam:account:manage', '账号管理', 'API'),
       (12, 'iam:role:manage', '角色管理', 'API'),
       (13, 'audit:read', '审计查询', 'API'),
       (14, 'audit:timeline', '门店时间轴', 'API');

INSERT INTO role_permission (role_id, permission_id)
VALUES (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8),
       (1, 9), (1, 10), (1, 11), (1, 12), (1, 13), (1, 14),
       (2, 1), (2, 2), (2, 3), (2, 5), (2, 6), (2, 7), (2, 9), (2, 13), (2, 14),
       (3, 1), (3, 2), (3, 3), (3, 5), (3, 6), (3, 7), (3, 9),
       (4, 1), (4, 5), (4, 7),
       (5, 1), (5, 13), (5, 14),
       (6, 1);

INSERT INTO role_scope_org (role_id, org_id)
VALUES (2, 1), (3, 2);

INSERT INTO field_permission (role_id, field_key, perm_level)
VALUES (1, 'ownerIdNo', 'FULL'),
       (1, 'bankAccount', 'FULL'),
       (1, 'managerPhone', 'FULL'),
       (1, 'ownerPhone', 'FULL'),
       (1, 'rentAmount', 'FULL');

INSERT INTO account (id, account, name, domain, password_hash, status, source, org_id,
                     mfa_required, mfa_secret, created_at, updated_at)
VALUES (1, 'admin', '总部管理员', 'INTERNAL',
        '$2y$10$6eh2LmTCZgYQjMod/UIgKO/larrmBtPU2itQUXOyt9ejftzzCWf/a', 'ACTIVE', 'LOCAL', 1,
        1, 'JBSWY3DPEHPK3PXP', NOW(6), NOW(6)),
       (2, 'sh.ops', '上海运营', 'INTERNAL',
        '$2y$10$6eh2LmTCZgYQjMod/UIgKO/larrmBtPU2itQUXOyt9ejftzzCWf/a', 'ACTIVE', 'LOCAL', 2,
        1, 'JBSWY3DPEHPK3PXP', NOW(6), NOW(6));

INSERT INTO account_role (account_id, role_id, created_at)
VALUES (1, 1, NOW(6)), (2, 3, NOW(6));

INSERT INTO dict_item (type, code, name, sort_no, status, extra_json, created_at, updated_at)
VALUES ('brand', 'HZ', '欢致', 10, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('brand', 'HT', '华天', 20, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('business_mode', 'DIRECT', '直营', 10, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('business_mode', 'FRANCHISE', '加盟', 20, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('business_mode', 'MANAGED', '管理输出', 30, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('city', 'SH', '上海', 10, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('city', 'BJ', '北京', 20, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('business_area', 'WAITAN', '外滩', 10, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('business_area', 'LUJIAZUI', '陆家嘴', 20, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('star_level', 'ECONOMY', '经济型', 10, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('star_level', 'COMFORT', '舒适型', 20, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('star_level', 'HIGH_END', '高端', 30, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('license_type', 'BUSINESS_LICENSE', '营业执照', 10, 'ENABLED',
        JSON_OBJECT('is_core', TRUE, 'conditional', '', 'region', ''), NOW(6), NOW(6)),
       ('license_type', 'FIRE', '消防合格证', 20, 'ENABLED',
        JSON_OBJECT('is_core', TRUE, 'conditional', '', 'region', ''), NOW(6), NOW(6)),
       ('license_type', 'HEALTH', '卫生许可证', 30, 'ENABLED',
        JSON_OBJECT('is_core', FALSE, 'conditional', '', 'region', ''), NOW(6), NOW(6)),
       ('contract_type', 'LEASE', '租赁合同', 10, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('contract_type', 'MANAGEMENT', '管理合同', 20, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('ext_system', 'PMS', 'PMS 系统', 10, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('ext_system', 'CRS', 'CRS 系统', 20, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('ext_system', 'FIN', '财务系统', 30, 'ENABLED', NULL, NOW(6), NOW(6)),
       ('ext_system', 'FRANCHISE', '加盟系统', 40, 'ENABLED', NULL, NOW(6), NOW(6));

INSERT INTO code_sequence (seq_name, next_val)
VALUES ('STORE_MD', 10000000);
