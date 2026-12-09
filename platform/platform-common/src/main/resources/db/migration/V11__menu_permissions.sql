-- V10 菜单权限种子数据（HOTE-22 联调 / 无权限页验证）
--
-- 背景：V7/V8/V9 中所有权限均为 perm_type='API' 且 route_path 为空，
--       PermissionRepository.findRoutePathsByAccountId 只查 perm_type='MENU' 且 route_path<>''
--       → 所有账号 routes 为空，登录后一律跳无权限页（见 HOTE-22 评论 01a259bb-f374）。
--
-- 说明：route_path 的末段与前端路由 name 对齐（PermissionService.deriveRouteName 取末段作为 routes[].name），
--       前端 SideMenu/路由守卫用 auth.hasRoute(name) 判定，故必须与 router/index.ts 的 name 一致。
--       只补带 meta.menu 的可见路由 + 门店详情（守卫需要）；路径本身仅作标识，菜单渲染用前端路由表。

INSERT INTO permission (id, code, name, perm_type, route_path)
VALUES
  (101, 'menu:dashboard',         '工作台',       'MENU', '/dashboard'),
  (102, 'menu:store-list',        '门店档案',     'MENU', '/store-list'),
  (103, 'menu:store-detail',      '门店详情',     'MENU', '/store-detail'),
  (104, 'menu:license-list',      '证照台账',     'MENU', '/license-list'),
  (105, 'menu:contract-list',     '合同台账',     'MENU', '/contract-list'),
  (106, 'menu:approval-box',      '变更审批',     'MENU', '/approval-box'),
  (107, 'menu:import-batch',      '批量导入',     'MENU', '/import-batch'),
  (108, 'menu:integration-manage','主数据接入',   'MENU', '/integration-manage'),
  (109, 'menu:migration-manage',  '历史迁移',     'MENU', '/migration-manage'),
  (110, 'menu:org-manage',        '组织与人事',   'MENU', '/org-manage'),
  (111, 'menu:dict-manage',       '字典管理',     'MENU', '/dict-manage'),
  (112, 'menu:account-manage',    '权限与账号',   'MENU', '/account-manage'),
  (113, 'menu:audit-log',         '操作日志',     'MENU', '/audit-log')
ON DUPLICATE KEY UPDATE code = code;

-- 总部管理员（role_id=1）：全部菜单
INSERT INTO role_permission (role_id, permission_id)
VALUES
  (1,101),(1,102),(1,103),(1,104),(1,105),(1,106),(1,107),
  (1,108),(1,109),(1,110),(1,111),(1,112),(1,113)
ON DUPLICATE KEY UPDATE role_id = role_id;

-- 城市运营（role_id=3）：日常业务菜单
INSERT INTO role_permission (role_id, permission_id)
VALUES (3,101),(3,102),(3,103),(3,104),(3,105),(3,106),(3,107)
ON DUPLICATE KEY UPDATE role_id = role_id;

-- 店长（role_id=4）：门店相关菜单
INSERT INTO role_permission (role_id, permission_id)
VALUES (4,101),(4,102),(4,103)
ON DUPLICATE KEY UPDATE role_id = role_id;

-- 审计员（role_id=5）：工作台 + 操作日志
INSERT INTO role_permission (role_id, permission_id)
VALUES (5,101),(5,113)
ON DUPLICATE KEY UPDATE role_id = role_id;
