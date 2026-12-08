# 酒店门店台账管理系统

统一的门店主数据与全过程记录平台。本仓库同时包含后端模块化单体与两套前端工程：

| 模块 | 位置 | 技术栈 / 说明 |
| --- | --- | --- |
| 后端单体 | `platform/` `modules/` `apps/` `pom.xml` `docker-compose.yml` | Java 17 · Spring Boot · Flyway · MySQL 8（admin-app 8080 / open-api 8081） |
| Web 前端 v1 | `frontend/` | Vue 3 · Element Plus · pnpm（契约驱动 Mock，HOTE-3/HOTE-4） |
| Web 前端 v2（React 版） | 仓库根目录 | Vite 5 · React 18 · Ant Design 5（首版交付登录页，HOTE-6） |
| 契约文档 | `docs/contracts/` | PRD v1.2 / API 文档 / openapi.yaml / 鉴权与错误码规范 |

---

# 台账系统 · 后端 + 前端 v1

统一的门店主数据与全过程记录平台。后端采用**模块化单体（modular monolith）**：`admin-app` 为管理端单体应用（端口 8080），`open-api` 为独立部署的对外开放网关（端口 8081，HMAC 通道），二者共用同一套业务模块与数据库迁移，通过启动扫描范围隔离组件。

契约三件套 v1.0（PRD v1.2 / API 接口文档 / API 出入参字段明细 / 接口鉴权与通用错误码规范 / 技术架构 / 开发任务拆解）已归档至 [`docs/contracts`](docs/contracts)。接口字段、错误码、数据模型均以契约为准。

## 当前进度（M1）

| 能力 | 状态 |
| --- | --- |
| 数据模型（13 组核心表，Flyway V1–V7） | 已完成 |
| 认证与鉴权骨架（本地账号 + 强制 MFA、JWT、RBAC、数据范围、字段级权限） | 已完成 |
| 门店主数据（建档/查重/详情/列表/变更/外部编码映射/门店划转） | 已完成 |
| 审计（append-only + 字段快照）与事务性 Outbox | 已完成 |
| open-api HMAC 通道（验签、调用日志、应用授权） | 骨架完成（业务开放接口 M2 起） |
| 证照 / 合同 / 生命周期 / 变更审批 / 导入 / 导出 / 通知 | 仅建表骨架，M2 起实现 |

## 架构与模块

```
platform/platform-common      通用底座：统一响应、错误码、安全上下文、加密、审计/Outbox SPI、Flyway 迁移
modules/module-iam            账号、角色、权限、组织、登录/MFA、数据范围与字段权限
modules/module-masterdata     门店主数据、字典、外部编码映射、门店划转、查重
modules/module-audit          审计查询、字段快照、门店时间轴
modules/module-distribution   开放网关：HMAC 验签、api_app 凭证、调用日志
modules/module-ledger-license / -contract / lifecycle / workflow / quality-import / query-export / notification
                              骨架模块（M1 仅占位）
apps/admin-app                管理端单体（扫描 common/iam/masterdata/audit）
apps/open-api                 开放网关（扫描 common/distribution）
```

依赖纪律由 ArchUnit 强制（`mvn verify` 中执行）：

- `common` 不依赖任何业务模块；
- `iam`、`masterdata`、`audit`、`distribution` 之间无环、按约定单向；
- `open-api` 不依赖 `iam/masterdata/audit/admin`，只依赖 `common + distribution`；
- `entity` 不依赖 `web`；包切片 `com.wehotel.ledger.(*)` 无循环。

## 快速启动

依赖：JDK 17、Maven 3.9+、Docker（本地 MySQL 或 Testcontainers）。

```bash
# 1. 启动 MySQL 8（自动创建库 ledger，账号 ledger/ledger）
docker compose up -d

# 2. 构建可执行 jar（Flyway 在应用启动时自动迁移）
mvn -pl apps/admin-app -am -DskipTests package
mvn -pl apps/open-api  -am -DskipTests package

# 3. 启动管理端（8080）
java -jar apps/admin-app/target/admin-app-0.1.0-SNAPSHOT.jar

# 4. 启动开放网关（8081，可选）
java -jar apps/open-api/target/open-api-0.1.0-SNAPSHOT.jar
```

常用环境变量（均有本地开发默认值，生产必须由密管注入）：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `LEDGER_DB_URL` | `jdbc:mysql://localhost:3306/ledger?...` | 数据库连接 |
| `LEDGER_DB_USER` / `LEDGER_DB_PASSWORD` | `ledger` / `ledger` | 数据库账号 |
| `LEDGER_JWT_SECRET` | 本地 Base64 密钥 | JWT HS256 签名密钥（生产必换） |
| `LEDGER_AES_KEY` | 本地 Base64 密钥 | 敏感字段/API Secret 的 AES-GCM 密钥（16/24/32 字节） |
| `LEDGER_ACCESS_TTL` / `LEDGER_LOGIN_TTL` | `1800` / `300` | 访问令牌 / 登录票据有效期（秒） |
| `SERVER_PORT` | `8080` / `8081` | 应用端口 |

## 演示账号

Flyway `V7__seed.sql` 内置开发用账号（**禁止用于生产**）：

| 账号 | 密码 | 角色 | 组织 | 数据范围 | 敏感字段 |
| --- | --- | --- | --- | --- | --- |
| `admin` | `Admin@12345` | 总部管理员（HQ_ADMIN） | 上海大区 | ALL | FULL |
| `sh.ops` | `Admin@12345` | 城市运营（CITY_OPS） | 上海 | CITY（`R_SH/C_SH`） | MASKED |

MFA 为强制项，TOTP 密钥均为 `JBSWY3DPEHPK3PXP`（RFC 6238 示例密钥）。可用任意 TOTP 工具或测试代码 `TotpVerifier.generate(secret)` 生成 6 位动态码。

登录流程：

```bash
# 1) 账号密码 -> 返回 login_token（mfa_required=true）
curl -s -X POST localhost:8080/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"account":"admin","password":"Admin@12345"}'

# 2) login_token + 6 位动态码 -> access_token（一次性票据）
curl -s -X POST localhost:8080/v1/auth/mfa \
  -H 'Content-Type: application/json' \
  -d '{"login_token":"<上一步返回值>","code":"123456"}'

# 3) 携带 Bearer 访问业务接口
curl -s localhost:8080/v1/stores -H "Authorization: Bearer <access_token>"
```

## 已实现接口

统一响应包 `{code, message, data, trace_id}`，JSON 字段使用 `snake_case`；错误码见 `ErrorCode`（契约 33 个通用码，另含 `SSO_UNAVAILABLE`）。

| 分组 | 方法 & 路径 | 说明 |
| --- | --- | --- |
| 认证 | `POST /v1/auth/login`、`POST /v1/auth/mfa`、`POST /v1/auth/logout` | 登录、MFA、注销（令牌吊销） |
| 认证 | `GET /v1/auth/permissions` | 当前账号角色/权限/数据范围/字段权限 |
| 认证 | `GET /v1/auth/sso/authorize` | 集团 SSO 占位，返回 503/50301（待 D-05） |
| 门店 | `GET /v1/stores` | 列表（数据范围过滤、脱敏、分页） |
| 门店 | `POST /v1/stores/duplicate-check` | 查重（相似度） |
| 门店 | `POST /v1/stores` | 建档（含查重确认、幂等、审计、Outbox） |
| 门店 | `GET /v1/stores/{code}` | 详情（字段级脱敏） |
| 门店 | `PATCH /v1/stores/{code}` | 变更（关键字段走审批 40916，其余写快照/审计/Outbox） |
| 门店 | `POST /v1/orgs/transfer-store` | 门店划转（权限即时跟随新归属） |
| 映射 | `GET/POST /v1/stores/{code}/ext-mappings` | 外部编码映射查询/新增 |
| 映射 | `PATCH/DELETE /v1/ext-mappings/{id}` | 映射修改/注销 |
| 字典 | `GET/POST /v1/dicts/{type}/items`、`PATCH /v1/dicts/{type}/items/{id}` | 字典查询/维护 |
| 组织 | `GET/POST /v1/orgs`、`PATCH/DELETE /v1/orgs/{id}` | 组织树维护 |
| 角色 | `GET/POST /v1/roles`、`PATCH /v1/roles/{id}` | 角色与权限点维护（角色编码由系统生成） |
| 账号 | `GET /v1/accounts`、`PATCH /v1/accounts/{id}/status`、`PATCH /v1/accounts/{id}/roles` | 账号查询、启停、改角色 |
| 审计 | `GET /v1/audit/logs`、`GET /v1/audit/field-snapshots`、`GET /v1/stores/{code}/timeline` | 审计查询、字段快照、门店时间轴 |
| 开放网关 | `GET /v1/open/ping` | HMAC 通道连通性验证（其余业务接口 M2） |

## 数据模型

Flyway 迁移位于 `platform/platform-common/src/main/resources/db/migration`：

| 版本 | 内容 |
| --- | --- |
| V1 | IAM：`account`、`role`、`permission`、`account_role`、`role_permission`、`role_scope_org`、`field_permission`、`org_node`、`login_token_ticket`、`revoked_token` |
| V2 | 主数据：`store`、`store_ext_mapping`、`store_tag`、`dict_item`、`code_sequence`、`idempotency_record` |
| V3 | 证照/合同/生命周期/变更审批/附件骨架表 |
| V4 | `audit_log`、`field_snapshot`、`outbox_event` |
| V5 | 导入/切换骨架表 |
| V6 | 分发网关：`api_app`、`api_call_log` |
| V7 | 组织/角色/权限/字典/演示账号种子数据 |

关键约束：门店编码 `MD + 8 位` 由 `code_sequence` 行内原子自增生成；重复门店以 `dup_key`（SHA-256）唯一约束兜底；映射 `(ext_system, ext_code)` 唯一；幂等以 `(account_id, idem_key, endpoint)` 唯一约束兜底。

## 测试

```bash
# 全量：单元测试 + ArchUnit 架构测试 + Testcontainers 端到端
mvn verify
```

覆盖内容：

- `SensitiveDataCodecTest`：AES-GCM 往返、随机 IV、篡改检测、非法密钥长度；
- `SecurityModelTest`：数据范围前缀匹配、字段级权限、上下文默认值；
- `TotpVerifierTest`：RFC 6238 测试向量与 ±1 时间窗；
- `DuplicateDetectorTest`：相似度权重与阈值、查重排序/排除；
- `ModuleDependencyArchTest` / `OpenApiArchitectureTest`：模块依赖与切片无环（10 条规则）；
- `AdminApiIntegrationTest`：真实 MySQL 8 + Flyway，覆盖登录/MFA、401/403、建档/查重/确认建账、字段脱敏、映射唯一性、字段快照/审计/Outbox、关键字段审批拦截、门店划转后数据范围变化。

结果：**37 个测试全部通过**（common 10、iam 5、masterdata 5、admin 14、open-api 3）。

### Docker API 版本说明

`AdminApiIntegrationTest` 使用 Testcontainers，无可用 Docker 时自动跳过（`disabledWithoutDocker = true`）。Docker Desktop 29+ 的守护进程要求 API ≥ 1.40，而项目内置的 docker-java 3.3.6 默认版本较低，需要显式指定：

```bash
# macOS Docker Desktop 示例
DOCKER_HOST=unix://$HOME/.docker/run/docker.sock \
  mvn -DargLine="-Dapi.version=1.44" verify
```

Linux/CI 上新版 Docker 同样支持 1.44，CI 已统一追加该参数。

## 已知偏差与延期

| 项 | 本期实现 | 说明 |
| --- | --- | --- |
| API Secret 存储 | AES-GCM 加密（`api_app.secret_cipher`） | HMAC 验签需还原明文，不能单向哈希 |
| 幂等 | 数据库唯一约束 + `INSERT IGNORE` | 未引入 Redis，降低 M1 依赖 |
| 权限缓存 | 每请求实时评估，不缓存 | 角色变更下一次请求即生效，性能优化留待压测后评估 |
| 审计分区 / 哈希链 | 普通表 + 时间索引 | 按月分区、逐条哈希链需 DBA 运维方案 |
| 集团 SSO | `/v1/auth/sso/authorize` 返回 503/50301 | 依赖 D-05 协议确认 |
| 证照/合同/生命周期/审批/导入/导出/通知 | 仅建表骨架 | M2–M4 按 WBS 实现 |
| 门店删除/关闭 | 未开放删除接口 | 归入生命周期模块（M2），`store:delete` 权限已预留 |
| OpenAPI diff 契约校验 | 未接入 CI | 契约文档已入库；差异校验列入 M2 质量门 |

## 待确认

- **D-05 集团 SSO 协议**：决定 SSO 接入方式与账号域映射，当前以本地账号 + MFA 过渡。
- **集团技术栈供给**（注册中心/配置中心/网关/APM）：当前为独立可运行单体，未接入集团组件。
- **真实数据量级**：影响审计分区、查询索引与导出策略。
- **KMS / 密钥管理**：`LEDGER_JWT_SECRET`、`LEDGER_AES_KEY` 的生产注入方式与轮换方案。
- **CI 契约门禁**：OpenAPI diff 工具与基线版本需与测试团队对齐。

## 分支与契约

- 开发分支：`agent/agent/01a23fc9`（后端骨架）/ `agent/agent/01a240a1`（前端 v1 最新，均已合入 master）
- 契约目录：`docs/contracts/`
- 代码结构：`platform/`（底座）、`modules/`（业务模块）、`apps/`（可部署应用）

---

# Web 前端 v2 · React 版（首版登录页）


B 端内部管理系统（门店店长 / 值班经理 / 集团督导使用）。前端统一在 `frontend/` 目录，以 Vue 框架实现；登录页与工作台视觉交互沿用 HOTE-6 设计方案。

## 技术栈

- Vite 6 + Vue 3 + TypeScript（`frontend/` 唯一前端工程）
- Element Plus 2（设计令牌集中配置于 `frontend/src/styles/main.scss`）
- vue-router 4 + Pinia + 契约驱动 Mock

## 本地运行

```bash
cd frontend
pnpm install
pnpm dev           # http://localhost:5180
```

类型检查 / 构建 / 测试：

```bash
pnpm typecheck
pnpm build
pnpm test
```

## Mock 登录账号

登录走契约驱动 Mock（`frontend/src/mock/`），演示账号：

| 通道 | 账号 | 密码 / 验证码 | 结果 |
| --- | --- | --- | --- |
| 内部账号 + MFA | `admin` | `Hq@2026` + 动态码 `123456` | 成功，跳转工作台 |
| 外部加盟账号 | `ext01` | `888888` | 成功，跳转工作台 |
| 其他任意组合 | — | — | 失败，toast 提示并保留输入 |

## 设计稿

依据 issue HOTE-6 设计师视觉方案与三张渲染图（桌面全貌 / 组件四态 / 移动端）实现。设计 token 集中在 `frontend/src/styles/main.scss`（:root），其中含由 React 版 `global.css` / `theme.ts` 迁移的令牌别名（`--control-h`、`--gold`、`--brand-split` 等），改值只需维护该文件。

## 目录结构

```
frontend/src/
  main.ts                 入口（Element Plus + Pinia + 路由 + Mock）
  App.vue                 根组件
  router/index.ts         权限元数据驱动的路由与守卫
  stores/auth.ts          会话 / 权限 / 三通道登录
  api/                    契约生成接口、类型、错误处理
  mock/                   契约驱动 Mock 引擎
  layout/                 全站布局（侧栏、顶栏、搜索、通知）
  styles/main.scss        设计令牌 + 全局样式
  views/login/            登录页（双栏品牌区 + 三通道 + 字段校验）
  views/dashboard/        工作台（登录欢迎条 + 指标带 + 动态）
  views/stores/           门店档案 / 详情
  views/error/            403 / 404
```
