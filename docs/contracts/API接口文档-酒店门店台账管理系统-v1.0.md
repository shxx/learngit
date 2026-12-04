# API 接口文档：酒店门店台账管理系统（契约评审稿）

**版本**：v1.0（OpenAPI 契约评审稿，未冻结）
**作者**：资深系统架构师-数字人
**日期**：2026-12-04
**依据**：PRD v1.2（定稿候选）＋《接口自助化测试用例 v1.0》（179 条，API-* 编号）＋ 架构设计 v1.0 ＋ WBS v1.2
**定位**：本文档是 WBS「契约先行」约束下 M1 首周 OpenAPI 契约评审的**输入草案**。接口路径与《接口自助化测试用例 v1.0》§4 建议草案对齐，业务断言不变；评审冻结后导出 OpenAPI 3.0 规范文件供前后端与测试共用。

**口径声明**

1. 预期行为以 **PRD v1.2 为准**；原型 8 处规则偏差（D-01~D-08）不进入契约：证照状态枚举无「已换证」、换证走审批原子生效、状态机按 PRD 4.5、查重按「地址+品牌+客房数」相似度、已到期合同不算合同生效、导出敏感列输出 `***` 不跳列、一致率仅由对账计算不可人工修改。
2. 凡依赖字段字典（10.1 #5）、编码规则（10.1 #2）、核心证照清单（10.1 #4）等未拍板项的字段，标注 **[待确认]**，冻结前不作为开发依据。
3. 每条接口标注「关联用例」（API-* 编号）与 AC，供契约评审逐条核对；未被 179 条用例覆盖的补充接口在 §7.2 单列，建议测试工程师补用例。

---

## 1. 通用约定

### 1.1 部署与基础路径

| 部署单元 | 基础路径 | 鉴权 | 说明 |
|---------|---------|------|------|
| admin-app（管理端） | `{{ADMIN_BASE}}/v1` | Bearer Token（内部域 / 外部域隔离） | 全部管理接口 |
| open-api（分发网关） | `{{OPEN_BASE}}/v1` | 应用凭证 HMAC 签名 | 只读查询、事件补偿拉取、对账上报、差异单 API 入口 |

同一代码库、两个部署 profile（架构 v1.0）；open-api 不暴露任何写业务档案的接口（对账上报/差异单仅写暂存与单据）。

### 1.2 鉴权

**内部账号**：SSO（OAuth2/OIDC，协议 [待确认 D-05]）优先；本地受控账号 + 强制 MFA 兜底。SSO 不可用返回 50301，**不提供绕过登录路径**。业务请求头 `Authorization: Bearer <token>`。

**外部账号（加盟店）**：独立账号域，账号 + 短信验证码登录；token 与内部域隔离，仅本店最小字段集，禁导出/跨店，账号带有效期到期自动冻结（AC-26/31）。

**open-api HMAC 签名**（与测试用例 §2.3 一致，评审冻结）：

```
timestamp      = 当前毫秒时间戳（服务端允许偏移 ±5 分钟 [建议值，待确认]）
body_hash      = SHA256(request_body)          # GET 无 body 时为空串 SHA256
string_to_sign = METHOD + "\n" + PATH + "\n" + timestamp + "\n" + body_hash
signature      = HEX( HMAC-SHA256(client_secret, string_to_sign) )
请求头：X-Client-Id / X-Timestamp / X-Signature
```

签名错误/凭证失效 → 40106；防重放：timestamp 偏移校验 + 签名一次性 [实现细节评审确认]。

### 1.3 响应信封与 HTTP 语义

```json
{ "code": 0, "message": "ok", "data": { }, "trace_id": "..." }
```

- `code=0` 成功；非 0 见 §2 错误码表（业务码前三位与 HTTP 状态码对齐）。
- HTTP 状态码承载语义：200 成功 / 201 创建成功 / 400 参数与格式 / 401 认证 / 403 授权 / 404 不存在 / 409 业务规则阻断 / 429 限流 / 503 依赖不可用。
- 参数校验失败（40001）时 `data.field_errors` 逐字段定位：`[{field, reason}]`（COM-04, COM-05、STORE-03, STORE-04）。
- 阻断类响应**不产生任何副作用**：version 不变、无业务审计写入、无事件（测试通用断言 #5）。
- 资源不存在统一 40401，不泄露敏感信息（COM-06）。

### 1.4 分页、排序、时间

- 分页：`page`（从 1 起，默认 1）、`size`（1~200，默认 20）；响应 `data = {list, total, page, size}`。超界页返回空 list + 正确 total（COM-07）；非法 size → 40001。
- 排序：`sort=field,asc|desc`，字段白名单校验，非法字段 → 40001（COM-08，契约决定：报错而非忽略）。
- 时间：date-time 用 ISO 8601 含时区（`2026-12-04T10:00:00+08:00`）；date 用 `yyyy-MM-dd`。

### 1.5 幂等与并发

- 写接口（POST）支持请求头 `Idempotency-Key: <UUID>`：服务端 24h 内去重，重复请求返回首次结果，不产生重复数据/重复审批动作（COM-09）。
- 唯一性最终由**数据库唯一约束**兜底（主编码、外部编码 (system_code, ext_code)、同店同类型活跃证照、字段集在途锁），并发冲突返回对应 409 码（STORE-07、MAP-03、LIC-06、APP-02）。
- 门店级 `version`：单调递增整数，每次生效写操作 +1；变更单携带 `base_version`，生效时比对，不一致 → 40905（AC-16）。事件幂等键 = `store_code + version`。

### 1.6 数据范围与脱敏（全链路统一）

- 数据范围按 `org_path` 前缀在统一拦截器过滤：列表自动限定并返回 `data_scope` 说明（QRY-08）；以 ID 直访越权资源 → 40302 + `permission_denied` 审计（AC-09、COM-03、AUD-05）。
- **admin 三处（详情/列表/导出）**：未授权敏感字段返回字符串 `"***"`，**不跳列**（AC-10/12，修正原型 D-07）。
- **open-api**：按应用授权字段集**过滤**——未授权字段不出现在响应中（OAPI-06），与 admin 的 `***` 机制不同但授权口径一致（COM-10）。
- 敏感字段清单（字段级授权）：`owner_id_no`（业主证件）、`bank_account`（银行账号）、`rent_amount` 及递增金额、`manager_phone`、`owner_phone`。完整范围 [待确认 10.2 #11]。敏感字段 AES-GCM 加密存储，脱敏在统一序列化层实现，前端不做二次还原。

### 1.7 读写路由

前置校验与生效事务强制主库；列表/导出/对账查询走从库（对调用方透明）。状态类变更单**生效时刻在主库重跑前置校验**（PRD 4.5 规则 4，LIF-06）。

---

## 2. 业务错误码表（本稿新定义，评审冻结后回填测试用例预期）

| code | HTTP | 含义 | 关联用例 |
|------|------|------|---------|
| 0 | 200/201 | 成功 | — |
| 40001 | 400 | 参数校验失败（含格式/必填/数值范围，`field_errors` 定位） | COM-04, COM-05、STORE-03, STORE-04, STORE-08、LIC-04, LIC-05, LIC-12、CON-02, CON-03、LIF-02、IMP-06, IMP-07、ORG-03、MAP-06、OAPI-10、COM-08 |
| 40002 | 400 | 模板格式不正确，请下载最新模板 | IMP-08 |
| 40101 | 401 | 未认证 / token 无效或过期 | COM-01, COM-02、AUTH-06 |
| 40102 | 401 | 凭据错误（密码/验证码） | AUTH-02 |
| 40103 | 401 | 账号已冻结/停用/到期（含离职、外部账号到期） | AUTH-03, AUTH-08, AUTH-12 |
| 40104 | 401 | MFA required / 校验失败 | AUTH-04 |
| 40106 | 401 | open-api 签名错误 / 凭证失效 | OAPI-04, OAPI-05 |
| 40301 | 403 | 无功能权限（角色不允许该操作） | DIC-03、AUTH-11、LIF-01 角色不足 |
| 40302 | 403 | 数据范围越权（+permission_denied 审计） | STORE-15、COM-03、ATT-05、AUTH-11 |
| 40303 | 403 | 自审限制：不能审批自己发起的单 | APP-09 |
| 40304 | 403 | 审批权限已收回（72h 升级后原审批人） | APP-12 |
| 40305 | 403 | 已关闭门店历史字段只读 | LIF-07 |
| 40306 | 403 | open-api 未授权资源/摘要 | OAPI-12 |
| 40401 | 404 | 资源不存在 | COM-06、OAPI-07 |
| 40901 | 409 | 并发创建冲突：该门店已被他人创建 | STORE-07 |
| 40902 | 409 | 外部编码已被占用（返回占用门店） | MAP-02, MAP-03（AC-14） |
| 40903 | 409 | 同类型已存在活跃证照，请走换证流程 | LIC-06 |
| 40904 | 409 | 该字段集有未完成变更单 | APP-02（AC-15） |
| 40905 | 409 | 版本冲突：数据已变更，请刷新后重试 | APP-05（AC-16） |
| 40906 | 409 | 非法状态流转（返回 allowed_targets） | LIF-03, LIF-10（AC-07） |
| 40907 | 409 | 前置校验不通过（返回 missing_items） | LIF-04, LIF-06（AC-08） |
| 40908 | 409 | 合同区间重叠且未填说明 | CON-05（AC-32） |
| 40909 | 409 | 编码重复（字典项 code / 合同编号） | DIC-05、CON-04 |
| 40910 | 409 | 组织节点下挂门店，不可删除 | ORG-06 |
| 40911 | 409 | 导入存在失败行，整批不入库 | IMP-03（AC-11） |
| 40912 | 409 | 校验结果已过期（>24h），请重新上传 | IMP-05 |
| 40913 | 409 | 迁移闸门未达标（返回 failed_conditions） | MIG-09（AC-28） |
| 40914 | 409 | 回滚确认批次号不符 | MIG-11（AC-29） |
| 40916 | 409 | 关键字段须走变更审批 | STORE-09（AC-03） |
| 40917 | 409 | 命中相似门店，需勾选确认+说明（返回 similar_stores） | STORE-05, STORE-06（AC-02） |
| 42901 | 429 | 触发限流（默认 50 QPS/应用 [建议值，待确认]） | OAPI-13 |
| 50301 | 503 | 统一登录暂不可用（SSO 故障，不绕过） | AUTH-05 |

PRD 已给文案的场景，`message` 引用 PRD 原文（如「该门店已存在有效营业执照，请走换证流程」「时间跨度超限，请分批查询」「单次最多 5000 行」）；其余文案评审定稿。

---

## 3. 公共数据结构与枚举

### 3.1 枚举字典（代码值 + 中文标签；契约传输用代码值）

**门店状态 store_status**（状态机维护，接口只读，PRD 4.5）

| 代码 | 标签 | 代码 | 标签 |
|------|------|------|------|
| PREPARING | 筹建中 | SUSPENDED | 暂停营业 |
| PENDING_OPEN | 待开业 | CLOSING | 闭店中 |
| OPEN | 营业中 | CLOSED | 已关闭 |
| RENOVATING | 改造中 | TERMINATED | 已终止（终态） |

**合法流转表**（唯一依据，原型多出的 7 条边不实现）：

| from → to | 路由 | 角色 |
|-----------|------|------|
| PREPARING → PENDING_OPEN | DIRECT | 城市运营及以上 |
| PREPARING → TERMINATED | APPROVAL | — |
| PENDING_OPEN → OPEN | DIRECT（前置校验） | 区域运营及以上（10.3 #15 待确认） |
| PENDING_OPEN → TERMINATED | APPROVAL | — |
| OPEN → RENOVATING / SUSPENDED | DIRECT | 城市运营及以上 |
| RENOVATING → OPEN；SUSPENDED → OPEN | DIRECT | 城市运营及以上 |
| OPEN → CLOSING | APPROVAL | — |
| CLOSING → CLOSED | APPROVAL | — |
| CLOSED → OPEN（重开） | APPROVAL（前置校验） | — |

DIRECT 必填 reason + effective_date；APPROVAL 生成 STATUS 字段集变更单，生效时刻主库重跑前置校验。进入 OPEN 前置校验：核心证照齐全且在有效期内、合同生效（**已到期合同不算**）、客房数已填。

**证照状态 license_status**（系统自动计算，不可人工修改；**无「已换证」**）：`VALID 有效 / EXPIRING 临期 / EXPIRED 已过期 / RENEWING 待换证 / REVOKED 已注销`。活跃 = VALID/EXPIRING/RENEWING，同店同类型同一时刻仅一条活跃（DB 唯一约束）。

**有效期模式 validity_mode**：`FIXED 固定期限 / PERMANENT 长期有效 / ANNUAL 年检类`。

**合同状态 contract_status**（按日期自动计算）：`ACTIVE 生效中 / EXPIRING 即将到期 / EXPIRED 已到期 / TERMINATED 已终止 / RENEWED 已续约`。

**合同类型 contract_type**：`LEASE 租赁 / FRANCHISE 加盟 / MANAGE 管理输出 / OTHER 其他`（是否含物业 [待确认 10.2 #8]）。

**经营模式 business_mode**：`DIRECT 直营 / FRANCHISE 加盟 / MANAGED 管理输出`。

**字段集 field_set**：`BASIC 基础信息 / LICENSE 证照 / CONTRACT 合同 / STATUS 状态`。四集并行、集内串行（DB 唯一约束锁）。

**变更单状态 cr_status**：`PENDING 待审批 / APPROVED 已通过生效 / REJECTED 已驳回 / WITHDRAWN 已撤回 / CONFLICT 冲突待重提 / CANCELLED 已作废`。

**变更类型 change_type**：`FIELD 字段变更 / LICENSE_RENEWAL 换证 / LICENSE_REVOKE 证照作废 / STATUS 状态流转 / LOGIC_DELETE 逻辑删除`。统一走变更单模型，payload 按类型区分。

**来源 source**：`MANUAL 手工 / API 接口 / MIGRATION 迁移`。

**合规标记 compliance_tag**（独立 tag，与状态机正交，可多个并存）：`LICENSE_EXPIRED 证照逾期 / LICENSE_MISSING 核心证照缺失 / LICENSE_RENEWING 证照待换证 / CONTRACT_EXPIRED_NO_RENEWAL 合同到期未续`（清单随核心证照字典冻结 [待确认]）。

**差异单状态 dispute_status**：`PENDING 待核实 / CORRECTING 修正中（本系统错误）/ NOTIFIED 已通知下游 / CLOSED 已闭环`。

**迁移批次状态 batch_status**：`VALIDATING 校验中 / VALIDATED 预校验通过 / SIGNED 已双签 / IMPORTED 已入库（事件抑制）/ PARALLEL 并行期 / SWITCHED 已切换 / ROLLED_BACK 已回滚 / FAILED 失败`。

### 3.2 Store（门店详情对象）

> 字段集为 PRD 4.1 分组示例，**完整字段字典冻结（10.1 #5）后增删**；标注 ★ 为关键字段（修改走变更审批），标注 🔒 为敏感字段（按授权脱敏）。

| 字段 | 类型 | 说明 |
|------|------|------|
| code | string | 主编码，系统生成（建议 MD+8 位序列 [待确认 10.1 #2]），创建后不可改 |
| name ★ | string | 门店名称 |
| former_names | string[] | 曾用名（只读累积） |
| brand_code ★ | string | 品牌（字典 brand） |
| business_mode ★ | enum | 经营模式 |
| region_org_id ★ / city_org_id ★ | string | 归属大区/城市组织节点 |
| org_path | string | 只读，组织路径（划转级联更新） |
| management_company ★ | string | 管理公司（换牌走变更，不新建档案） |
| province / city / district | string | 省/市/区县（字典） |
| address ★ | string | 详细地址 |
| longitude / latitude | number | 经纬度（地图选点 P1） |
| business_area | string | 商圈（字典） |
| building_area | number | 建筑面积 ㎡ |
| room_count ★ | int | 客房数，>0；开业前置必填 |
| meeting_room_count / parking_count | int | 会议室数/停车位 |
| opening_date / listing_date | date | 开业日期/挂牌日期 |
| star_level | string | 星级/档次（字典） |
| customer_segment | string | 客群定位 |
| status | enum | 门店状态（只读，状态机维护） |
| manager_name | string | 店长姓名（必填） |
| manager_phone 🔒 | string | 店长电话，11 位 |
| owner_name ★ | string | 业主名称 |
| owner_phone ★🔒 | string | 业主联系方式 |
| owner_id_no 🔒 | string | 业主证件号（加密存储） |
| bank_account 🔒 | string | 银行账号（加密存储）[待确认字段字典] |
| license_no | string | 营业执照号 |
| credit_code | string | 统一社会信用代码，18 位格式校验 |
| compliance_tags | object[] | 只读，`[{code,label,since}]` |
| version | int | 只读，门店级单调版本 |
| draft | bool | 草稿标记（草稿不生成主编码，契约决定，见 §8） |
| license_summary | object | 只读 `{total, expiring, expired, missing_core[]}` |
| contract_summary | object | 只读 `{active, expiring}` |
| ext_mappings | object[] | 只读摘要，见 3.6 |
| created_at / updated_at / created_by | — | 审计元数据 |

**StoreListItem**：Store 子集（code/name/brand_code/business_mode/city_org_id/status/room_count/compliance_tags/version/updated_at + 列配置扩展字段），敏感字段同样 `***`。

### 3.3 License（证照）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 证照记录 ID |
| store_code | string | 所属门店 |
| type_code | string | 证照类型（字典 license_type，含 is_core/条件核心属性、地区扩展项 [待确认 10.1 #4]） |
| license_no | string | 证照编号 |
| issuing_authority | string | 发证机关 |
| issue_date | date | 发证日期 |
| validity_mode | enum | FIXED / PERMANENT / ANNUAL |
| valid_from / valid_to | date | FIXED 必填起止；PERMANENT 时 valid_to=null |
| next_inspection_date | date | ANNUAL 必填，按年检周期计算临期/逾期 |
| status | enum | 只读，系统计算（3.1） |
| is_active | bool | 只读，活跃记录标记 |
| renewal_in_progress | bool | 只读，换证单在途（临期清单高亮「换证办理中」） |
| days_left | int | 只读，剩余天数（PERMANENT 为 null） |
| attachment_ids | string[] | 附件 |
| created_at / updated_at | — | — |

### 3.4 Contract（合同）

| 字段 | 类型 | 说明 |
|------|------|------|
| id / store_code | string | — |
| contract_no | string | 合同编号，全局唯一（40909） |
| type | enum | 合同类型 |
| party_a / party_b | string | 签约主体/对方主体 |
| start_date / end_date | date | 合同起止（止≥起） |
| amount_type | enum | RENT 租金 / FRANCHISE_FEE 加盟费 |
| rent_amount 🔒 | number | 首期金额（敏感，按授权脱敏） |
| escalation 🔒 | object | 结构化递增：`{period_years:int(每 N 年), method: FIXED_AMOUNT|PERCENTAGE, base: FIRST_PERIOD|LAST_PERIOD, value:number}`；参数不完整阻断 |
| status | enum | 只读，按日期自动计算 |
| renewal_status | string | 续约状态 |
| overlap_remark | string | 区间重叠说明（重叠时必填，留痕） |
| attachment_ids | string[] | 附件 |
| attachment_missing | bool | 只读，无附件标记（允许保存） |
| days_left | int | 只读 |

### 3.5 ChangeRequest（变更单）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 单号（建议 CR-yyyy-序列） |
| store_code / field_set / change_type | — | 见枚举 |
| items | object[] | `[{field, before, after, reason}]` 字段级前后对比（FIELD 类） |
| payload | object | LICENSE_RENEWAL：`{old_license_id, new_license{...}}`；STATUS：`{to_status, effective_date}`；LOGIC_DELETE：`{reason}`；LICENSE_REVOKE：`{license_id, reason}` |
| base_version | int | 提交时门店版本快照 |
| reason | string | 变更原因（必填） |
| attachment_ids | string[] | 附件（变更单/证明材料） |
| applicant / approver | object | 发起人/当前审批人 `{user_id,name,org}` |
| approver_chain | object[] | 解析与委托/升级链留痕 `[{user, action: RESOLVED|DELEGATED|ESCALATED|TRANSFERRED, at, reason}]` |
| status | enum | cr_status |
| source | enum | MANUAL / API / MIGRATION |
| opinion / reject_reason | string | 审批意见/驳回原因（驳回必填） |
| timeout_flags | object | 只读 `{reminded_48h, escalated_72h}` |
| submitted_at / processed_at | datetime | — |

### 3.6 其他对象

- **ExtMapping**：`{id, store_code, system_code(字典 ext_system), ext_code, created_by, created_at, updated_at}`；(system_code, ext_code) 全局唯一。
- **OrgNode**：`{id, name, level: REGION|CITY|STORE, parent_id, org_path, store_code?, children[]}`；三级约束、不成环。
- **DictItem**：`{id, type, code, name, sort, status: ENABLED|DISABLED, extra{is_core?, region?}}`。
- **Attachment**：`{id, file_name, size, content_type, biz_type, biz_id, uploaded_by, uploaded_at}`。
- **LifecycleEvent**：`{id, store_code, type: STATUS_CHANGE|REMARK|..., from_status?, to_status?, content, operator, effective_date, occurred_at, source_ref}`；不可删除（无删除接口）。
- **AuditLog**：`{id, type, operator, time, ip, target, detail, source_ref}`；type ∈ login/create/edit/delete/approve/withdraw/delegate/import/export/permission_change/api_call/permission_denied/account_freeze。
- **FieldSnapshot**：`{id, store_code, field, before, after, operator, time, ip, source_ref(来源单据)}`。
- **EventEnvelope**（outbox 事件 / Webhook / 补偿拉取统一结构）：`{event_id, event_type, store_code, store_version, changed_fields[], occurred_at, data(授权字段快照), baseline_version?}`；event_type ∈ store.created / store.updated / store.status_changed / license.created / license.renewed / license.revoked / contract.created / contract.updated / migration.baseline / migration.rollback。
- **ApiApp**：`{id, name, client_id, authorized_field_sets[], data_scope{brands[],cities[],statuses[]}, webhook_url, rate_limit_qps, status: ENABLED|DISABLED, created_at}`；client_secret 仅创建/重置时返回。
- **MigrationBatch**：`{id, batch_no(MI-yyyy-序列), source_name, total_rows, status, sign_offs[{user,signed_at}], suppress_events: true, reconcile_summary, created_by, created_at}`。
- **Notification**：`{id, type, title, content, link, read, created_at}`。

---

## 4. 接口定义（M1：认证 / 组织 / 字典 / 档案 / 映射 / 附件）

> 每接口给出：方法与路径、权限、请求字段、响应、错误码、关联用例。未标注「补充」的接口均在 179 条用例覆盖范围内。

### 4.1 认证与权限（AUTH）

#### 4.1.1 POST /v1/auth/login — 内部本地账号登录

| 请求字段 | 类型 | 必填 | 校验/说明 |
|---------|------|------|----------|
| account | string | 是 | 本地受控账号 |
| password | string | 是 | 错误 → 40102；连续失败锁定策略 [待确认契约] |

响应 `data`：`{login_token, mfa_required: true, user{id,name,roles}, expires_in}`。本地账号强制 MFA，login_token 为临时凭证，未完成 MFA 前调业务接口 → 40104。冻结账号 → 40103，已颁发 token 同步失效。
错误：40102 / 40103。用例：AUTH-01, AUTH-02, AUTH-03。

#### 4.1.2 POST /v1/auth/mfa — MFA 校验完成登录

请求：`login_token`（必填）、`mfa_code`（必填，6 位数字）。
响应：`{token, expires_in, user}`。错误：40104（码错误）/ 40101。用例：AUTH-04。

#### 4.1.3 GET /v1/auth/sso/login ＋ GET /v1/auth/sso/callback — SSO 登录（补充）

login 302 至集团 IdP；callback 携带 `code` 换取本系统 token。SSO 适配层故障 → 50301「统一登录暂不可用」，无绕过路径。协议 [待确认 D-05]。用例：AUTH-05。

#### 4.1.4 POST /v1/auth/logout — 注销（补充）

使当前 token 失效。响应 `{}`。

#### 4.1.5 GET /v1/auth/permissions — 权限元数据（前端路由/按钮驱动）

响应 `data`：

| 字段 | 类型 | 说明 |
|------|------|------|
| routes | object[] | `[{path, name, permission}]` 可见路由 |
| buttons | string[] | 按钮级权限码 |
| data_scope | object | `{type: ALL|REGION|CITY|STORE, org_ids[]}` |
| field_permissions | object | `{field: FULL|MASKED|HIDDEN}` 字段级授权 |
| roles | string[] | 当前角色 |

权限变更**实时生效**（契约决定：权限不入 token，服务端实时评估 + ≤60s 短缓存；AUTH-10 按此断言，评审确认）。用例：AUTH-09, AUTH-10。

#### 4.1.6 POST /v1/ext-auth/sms-code — 外部账号短信验证码（补充）

请求：`account`。限流防轰炸；测试环境验证码获取方式 [待确认]。

#### 4.1.7 POST /v1/ext-auth/login — 外部账号登录

请求：`account`（必填）、`sms_code`（必填）。
响应：`{token, expires_in, store_code, account_expire_at}`。会话与内部域隔离；账号到期 → 40103 并记审计，旧 token 失效（AC-31）。用例：AUTH-07, AUTH-08。

#### 4.1.8 账号与角色管理（补充，WBS BE1-05/06、FE1-04；用例未覆盖，见 §7.2）

| 接口 | 说明 |
|------|------|
| GET /v1/accounts?keyword=&status= | 内部账号列表（HR 同步 + 本地） |
| PATCH /v1/accounts/{id}/status `{status: ACTIVE|FROZEN, reason}` | 启停/冻结，权限回收留痕（AC-27 联动） |
| PATCH /v1/accounts/{id}/roles `{role_ids[]}` | 角色分配，变更留痕 |
| GET/POST /v1/roles；PATCH /v1/roles/{id} | 角色 CRUD：`{name, data_scope_type, org_ids[], function_permissions[], field_permissions{}}` |
| GET/POST /v1/ext-accounts；PATCH /v1/ext-accounts/{id} | 外部账号开通/冻结/续期：`{store_code, name, mobile, expire_at, allowed_fields[]}`（最小字段集） |

### 4.2 组织与 HR 同步（ORG）

#### 4.2.1 GET /v1/orgs — 组织树查询

参数：`tree=true`（默认）。响应：OrgNode 树（大区—城市—门店三级，含 org_path）。用例：ORG-02。

#### 4.2.2 POST /v1/orgs — 创建节点

请求：`parent_id`（必填）、`name`（必填）、`level`（必填，REGION/CITY/STORE）。
校验：最多三级、不成环，违反 → 40001。权限：总部管理员。用例：ORG-01, ORG-03。

#### 4.2.3 PATCH /v1/orgs/{id} — 修改节点

请求：`name`。留痕。

#### 4.2.4 DELETE /v1/orgs/{id} — 删除节点

节点下挂门店 → 40910「请先移出门店」。用例：ORG-06。

#### 4.2.5 POST /v1/orgs/transfer-store — 门店划转

请求：`store_code`（必填）、`to_org_id`（必填）、`reason`（必填）。
行为：org_path 级联更新；数据权限**即时跟随新归属**（原城市运营失权 40302、新城市运营可见）；划转留痕。用例：ORG-04（AC-25）。

#### 4.2.6 GET /v1/hr/sync-conflicts — HR 同步冲突清单

参数：`status`、分页。响应：冲突条目 `[{id, type, hr_value, local_value, detected_at, status}]`。保留最近一次有效同步，冲突不污染组织树。用例：ORG-05。

#### 4.2.7 POST /v1/hr/sync — 手动触发 HR 同步（补充）

每日 Job 自动执行；管理员可手动触发。行为：组织/在职适配；每日对账在职名单，**差集账号自动冻结**、权限回收、在途审批单自动转交（AC-27，联动 APP-11）。响应 `{sync_id, status}`。用例：AUTH-12。

### 4.3 字典管理（DIC）

字典类型 type ∈ brand / business_mode / city / business_area / star_level / license_type / contract_type / ext_system（清单随字典冻结 [待确认 10.1 #5]）。维护仅总部管理员（40301）。

| 接口 | 请求 | 响应/行为 | 用例 |
|------|------|----------|------|
| GET /v1/dicts/{type}/items?include_disabled= | — | DictItem[]（启用项+排序） | DIC-01 |
| POST /v1/dicts/{type}/items | `{code必填, name必填, sort, extra{}}` | 201；code 重复 → 40909；缓存失效后会话可见 | DIC-02, DIC-03, DIC-05 |
| PATCH /v1/dicts/{type}/items/{id} | `{name?, sort?, status?: ENABLED|DISABLED}` | 停用后不可新选，**存量引用展示不受影响** | DIC-04 |

### 4.4 门店档案（STORE）

#### 4.4.1 GET /v1/stores — 多条件检索（从库）

| 参数 | 类型 | 说明 |
|------|------|------|
| keyword | string | 编码/名称/地址模糊 |
| code / name | string | 精确/模糊 |
| brand / business_mode | string | 字典值 |
| region_org_id / city_org_id | string | 组织节点 |
| status | enum | 门店状态 |
| license_status | enum | 证照状态（存在该状态证照的门店） |
| contract_expiry_from / to | date | 合同到期区间 |
| compliance_tag | string | 合规标记 |
| page / size / sort | — | 见 1.4 |

响应：`{list: StoreListItem[], total, page, size, data_scope{说明自动限定范围}}`。越权直访 → 40302。用例：STORE-15, STORE-16、QRY-01, QRY-02, QRY-08（AC-09）。

#### 4.4.2 POST /v1/stores/duplicate-check — 查重预检

请求：`address`（必填）、`brand_code`（必填）、`room_count`（必填）、`name`（可选辅助）。
口径：**「地址+品牌+客房数」相似度检测**（AC-02；相似度算法与阈值评审定稿 [待确认]）。
响应：`{hit: bool, similar_stores: [{code,name,address,brand_code,room_count,similarity}]}`，提示「检测到 N 条相似门店，请核实是否重复建档」。用例：STORE-05。

#### 4.4.3 POST /v1/stores — 建档 / 存草稿

请求：StoreCreate（3.2 可写字段，字典受控）＋

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| draft | bool | 否 | true=存草稿：**不生成主编码**、不执行完整必填（契约决定，产品确认） |
| dup_confirmed | bool | 命中相似时必填 | 勾选「已核实非重复」 |
| confirm_remark | string | dup_confirmed=true 时必填 | 核实说明，写入审计 |

校验：动态必填（按目标状态）、格式（电话 11 位、客房数>0、信用代码 18 位）→ 40001 逐字段定位；命中相似且未确认 → 40917（返回 similar_stores）；并发同名同址唯一复核 → 40901「该门店已被他人创建」。
响应 201：`{code, version: 1, status: PREPARING}`；生成创建审计 + store.created 事件。用例：STORE-01, STORE-02, STORE-03, STORE-04, STORE-05, STORE-06, STORE-07（AC-01/02）。

#### 4.4.4 GET /v1/stores/{code} — 门店详情

响应：Store 全量（3.2）＋ `allowed_status_targets`（见 4.9.1）。敏感字段按角色 `***`。用例：STORE-14、QRY-04（AC-10）。

#### 4.4.5 PATCH /v1/stores/{code} — 非关键字段直改

请求：仅非关键字段（联系信息非敏感部分、商圈、停车位等，清单随字典冻结）。
阻断：主编码修改 → 40001；关键字段 → 40916「请走变更审批流程」；已关闭门店历史字段 → 40305。
响应：`{version}`（+1），字段快照留痕。用例：STORE-08, STORE-09, STORE-10、LIF-07。

#### 4.4.6 POST /v1/stores/{code}/logic-delete — 逻辑删除发起

权限：仅总部管理员。请求：`reason`（必填）。
行为：生成 LOGIC_DELETE 变更单（走审批），**删除未生效**；审批通过后列表不可见，审计/历史保留可查，无物理删除。响应：`{change_request_id}`。用例：STORE-11, STORE-12。

### 4.5 外部编码映射（MAP）

| 接口 | 请求 | 响应/行为 | 错误 | 用例 |
|------|------|----------|------|------|
| GET /v1/stores/{code}/ext-mappings | — | ExtMapping[] | — | — |
| POST /v1/stores/{code}/ext-mappings | `{system_code必填(字典), ext_code必填}` | 201；留痕 | 40902（返回 occupied_store_code）/ 40001（字典未配置） | MAP-01, MAP-02, MAP-03, MAP-06（AC-14） |
| PATCH /v1/ext-mappings/{id} | `{ext_code, reason必填}` | 变更人/时间/原因留痕 | 40902 | MAP-04 |
| DELETE /v1/ext-mappings/{id}?reason= | reason 必填 | 逻辑删除，历史保留 | — | MAP-05 |

并发同码由 DB 唯一约束 (system_code, ext_code) 兜底，后到方 40902。

### 4.6 附件（ATT）

#### 4.6.1 POST /v1/attachments — 上传（multipart）

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| file | binary | 是 | ≤10MB；**按内容魔数校验**（非扩展名）；白名单 pdf/jpg/png/xlsx/docx [待确认] |
| biz_type | enum | 是 | license / contract / change_request / other |
| biz_id | string | 否 | 关联单据（可后补） |

响应：Attachment。入 OSS 私有桶、存储加密。错误：40001「文件类型不支持或超过 10MB」。用例：ATT-01, ATT-02, ATT-03。

#### 4.6.2 GET /v1/attachments/{id}/download-url — 签名下载

响应：`{url, expires_at}`（短时效签名 URL，默认 5 分钟 [待确认契约]；过期失效）。无权限 → 40302；每次下载写审计（人/时间/附件）。用例：ATT-04, ATT-05, ATT-06。

---

## 5. 接口定义（M2：证照 / 合同 / 生命周期 / 变更审批 / 导入 / 查询导出）

### 5.1 证照台账（LIC）

#### 5.1.1 GET /v1/stores/{code}/licenses — 门店证照列表

参数：`status`、`include_history=true`（默认仅活跃+近期历史）。响应：License[]（3.3）。

#### 5.1.2 POST /v1/stores/{code}/licenses — 登记证照（新增直接生效）

| 请求字段 | 类型 | 必填 | 校验 |
|---------|------|------|------|
| type_code | string | 是 | 字典 license_type（含地区扩展项） |
| license_no | string | 是 | — |
| issuing_authority | string | 是 | 发证机关 |
| issue_date | date | 是 | — |
| validity_mode | enum | 是 | FIXED / PERMANENT / ANNUAL |
| valid_from / valid_to | date | FIXED 必填 | 止≥起，否则 40001「有效期止不能早于起始日期」；FIXED 缺止期 → 40001「请选择有效期模式或填写截止日期」 |
| next_inspection_date | date | ANNUAL 必填 | 按年检周期计算临期/逾期 |
| attachment_ids | string[] | 否 | 附件 |

行为：同店同类型已有活跃记录 → 40903「该门店已存在有效营业执照，请走换证流程」（DB 活跃唯一约束）。PERMANENT 状态恒 VALID，不进临期/过期清单（AC-19）。
响应 201：License（status 系统计算）。用例：LIC-01, LIC-02, LIC-03, LIC-04, LIC-05, LIC-06（AC-19）。

#### 5.1.3 POST /v1/stores/{code}/licenses/renewal — 发起换证变更单

请求：`old_license_id`（必填）、`new_license{5.1.2 字段}`（必填）、`reason`（必填）、`attachment_ids`。
行为：生成 **LICENSE_RENEWAL 变更单**（作旧+新证同单）；在途期间旧证仍活跃、`renewal_in_progress=true`（临期清单高亮「换证办理中」，状态展示「待换证」语义）；**审批通过时同一事务**旧证置 REVOKED、新证生效，无「无有效证照」中间态，事件一次发布（AC-20）；驳回旧证恢复原状态，需重新发起。
响应：`{change_request_id}`。用例：LIC-07, LIC-08, LIC-09（AC-20；修正原型 D-02）。

#### 5.1.4 POST /v1/stores/{code}/licenses/{id}/revoke — 证照作废发起（补充）

证照作废属审批范围（PRD 4.6）。请求：`reason`（必填）。生成 LICENSE_REVOKE 变更单，审批通过后置 REVOKED。响应 `{change_request_id}`。

#### 5.1.5 PATCH /v1/stores/{code}/licenses/{id} — 证照信息更正

仅非状态字段（编号/机关/日期/附件）；请求含 `status` → 40001「证照状态由系统自动计算，不可人工修改」。关键更正（有效期）走 LICENSE 字段集变更单 [评审确认粒度]。用例：LIC-12。

#### 5.1.6 GET /v1/licenses/expiring — 临期清单（90 天）

参数：`days=90`（默认）、`store_code`、`type_code`、分页。
响应：`{list: License＋store_name＋days_left, total}`。PERMANENT 不在列；年检类按下次年检日计算（逾期 → EXPIRED 计入合规异常）。门店详情同步展示；证照过期 → 门店打 LICENSE_EXPIRED 标记，**状态机状态不变**（AC-06）。用例：LIC-10, LIC-11, LIC-13（AC-05/06）。

### 5.2 合同台账（CON）

#### 5.2.1 GET /v1/contracts — 合同检索（补充，原型合同台账页）

参数：`keyword`（编号/主体）、`type`、`status`、`store_code`、分页。响应：Contract[]（租金脱敏）。

#### 5.2.2 GET /v1/stores/{code}/contracts — 门店合同列表

响应：Contract[]（3.4）。

#### 5.2.3 POST /v1/stores/{code}/contracts — 新增合同

请求：3.4 可写字段（contract_no/type/party_a/party_b/start_date/end_date/amount_type/rent_amount/escalation/attachment_ids）＋ `overlap_remark`（条件必填）。

| 校验 | 错误 |
|------|------|
| 起止倒置 / 递增参数不完整（如百分比方式缺 value） | 40001 |
| 合同编号重复 | 40909 |
| 同店时间区间重叠且无 overlap_remark | 40908（AC-32）；填说明后可保存并留痕 |
| 无附件 | 允许保存，`attachment_missing=true` |

响应 201：Contract。合同关键金额后续修改走 CONTRACT 字段集变更单。用例：CON-01, CON-02, CON-03, CON-04, CON-05, CON-06, CON-09（AC-32）。

#### 5.2.4 GET /v1/contracts/{id} — 合同详情

响应：Contract。租金/递增金额：财务/法务/管理员明文，其他角色 `***`。用例：CON-08, CON-10。

#### 5.2.5 GET /v1/contracts/{id}/rent-schedule — 按年度租金查询

参数：`year`（可选；缺省返回逐年列表）。
响应：`{schedule: [{year, amount}], requested_year?, amount?}`；按结构化递增计算（首期×(1+5%)^n 等，AC-21）。金额按角色脱敏。用例：CON-07（AC-21）。

#### 5.2.6 GET /v1/contracts/expiring — 合同临期清单（180/90/30 天）

参数：`bucket=180|90|30`、`store_code`、分页。响应：Contract＋days_left；按剩余天数进入对应区间。合同状态自动计算（生效中/即将到期/已到期），不可人工改。用例：CON-10, CON-11。

### 5.3 生命周期与状态机（LIF）

#### 5.3.1 GET /v1/stores/{code}/status-options — 合法流转选项（补充，前端下拉数据源）

响应：`{current_status, targets: [{to_status, route: DIRECT|APPROVAL, required_role, preconditions_met, missing_items[]}]}`。仅返回 3.1 流转表中的合法边。

#### 5.3.2 POST /v1/stores/{code}/status-transitions — 状态流转

| 请求字段 | 类型 | 必填 | 说明 |
|---------|------|------|------|
| to_status | enum | 是 | 目标状态 |
| reason | string | 是 | 缺失 → 40001 |
| effective_date | date | 是 | 生效日期 |

行为分支：
- **DIRECT**：角色校验（40301）→ 前置校验（进 OPEN 时：核心证照齐全有效、合同生效（已到期不算）、客房数已填；不满足 → 40907 返回 missing_items）→ 200 `{version, event_id}`，生命周期事件生成。
- **APPROVAL**（营业中→闭店中、闭店中→已关闭、重开、→已终止）：生成 STATUS 字段集变更单 → 201 `{change_request_id}`，**未通过前状态不变**；生效时刻主库重跑前置校验（40907，覆盖交叉变更）。
- 非法边 → 40906（返回 allowed_targets；原型 D-01 多出的 7 条边不放行）；已终止终态任意流转 → 40906。

用例：LIF-01, LIF-02, LIF-03, LIF-04, LIF-05, LIF-06, LIF-09, LIF-10（AC-07/08/13；修正原型 D-01/D-04/D-06）。

#### 5.3.3 GET /v1/stores/{code}/lifecycle-events — 生命周期时间轴

参数：`from`/`to`/`type`、分页。响应：LifecycleEvent[] 时间倒序；**无删除接口**。用例：LIF-11。

#### 5.3.4 POST /v1/stores/{code}/lifecycle-events — 追加事件/备注

请求：`type=REMARK`、`content`（必填）。**已关闭门店允许追加**（4.5 规则 5）；历史业务字段仍只读（40305）。用例：LIF-08。

#### 5.3.5 GET /v1/stores/{code}/tags — 合规异常标记

响应：`{tags: [{code, label, since}]}`；多标记并存（证照逾期+合同到期未续），与状态机正交。用例：LIF-12（AC-06）。

### 5.4 变更单与审批（APP）

#### 5.4.1 GET /v1/change-requests — 审批工作台列表

参数：`box=todo|done|mine`（必填）、`status`、`store_code`、分页。响应：ChangeRequest 摘要[]＋total。用例：APP-13。

#### 5.4.2 POST /v1/change-requests — 提交变更单

| 请求字段 | 类型 | 必填 | 说明 |
|---------|------|------|------|
| store_code | string | 是 | — |
| field_set | enum | 是 | BASIC/LICENSE/CONTRACT/STATUS |
| change_type | enum | 是 | 默认 FIELD |
| items | object[] | FIELD 必填 | `[{field, after, reason}]`；before 由服务端按 base_version 取快照 |
| reason | string | 是 | 整单原因 |
| attachment_ids | string[] | 否 | — |

行为：字段集在途锁检查（DB 唯一约束）→ 40904「该字段集有未完成变更单」（其他字段集不受影响，AC-15）；快照前值/后值/base_version；**审批人解析**：门店变更→城市运营、城市→大区、跨区→总部；无匹配兜底上级组织、最终兜底总部主数据管理员；解析结果快照到 approver_chain；自审限制在审批时校验。多层级字段同单按最高层级审批（不拆单）。换牌/翻牌/管理方变更通过本接口修改 brand_code/management_company 等归属字段，**主编码不变、不新建档案**（STORE-13）。
响应 201：`{id, base_version, approver}`。用例：APP-01, APP-02, APP-03, APP-10, STORE-13（AC-03/15）。

#### 5.4.3 GET /v1/change-requests/{id} — 单据详情

响应：ChangeRequest 全量（3.5）：字段级前后对比、原因、附件、发起人/审批人、委托链、超时标记、来源。用例：APP-14。

#### 5.4.4 POST /v1/change-requests/{id}/approve — 审批通过

请求：`opinion`（可选）。
生效事务（同库同事务）：base_version 比对（不一致 → 40905，单据置 CONFLICT「冲突待重提」，锁保留，提示「数据已变更，请刷新后重试」）→ 状态类主库重跑前置校验（40907）→ 字段写回/换证原子作旧+新/状态流转 → version+1 → 审计快照 → outbox 事件。
权限：自审 → 40303；72h 升级后原审批人 → 40304。
响应：`{store_version, event_id}`。用例：APP-04, APP-05, APP-09, APP-12、LIF-06、LIC-08（AC-03/04/16/18/20）。

#### 5.4.5 POST /v1/change-requests/{id}/reject — 驳回

请求：`reason`（**必填**，缺失 → 40001）。原档案不变；单据 REJECTED；通知发起人。换证单驳回旧证恢复原状态。用例：APP-06、LIC-09。

#### 5.4.6 POST /v1/change-requests/{id}/withdraw — 撤回

仅**发起人**且审批人**处理前**；他人 → 40301。单据 WITHDRAWN 作废，不产生变更，释放字段集锁。用例：APP-07。

#### 5.4.7 POST /v1/change-requests/{id}/delegate — 委托/改派

请求：`to_user_id`（必填，校验同权限）、`reason`（可选）。新审批人待办可见、原审批人待办移除、委托链留痕。审批人离职由 HR 同步自动转交上级（TRANSFERRED 留痕，AC-17）。用例：APP-08, APP-11（AC-17）。

**超时机制（Job，无独立接口）**：待审 48h 提醒一次；72h 升级至上级审批人，**原审批人权限收回**（approve → 40304），升级留痕（AC-18）。用例：APP-12。审批结果通知见 5.8。

### 5.5 批量导入（IMP，两段式）

#### 5.5.1 GET /v1/import/template — 模板下载

响应：xlsx 文件流；列与字段字典一致。用例：IMP-10。

#### 5.5.2 POST /v1/import/batches — 上传＋预校验（multipart）

请求：`file`（≤20MB、≤5000 行，超限 → 40001「单次最多 5000 行」；模板列缺失/错位 → 40002）。
响应：`{batch_id, status: VALIDATING|VALIDATED, total_rows, success_rows, fail_rows, errors: [{row, field, reason}], expires_at(校验完成+24h)}`。逐行错误定位（AC-11）。大文件异步校验时先返回 VALIDATING，轮询 5.5.3。用例：IMP-01, IMP-02, IMP-06, IMP-07, IMP-08。

#### 5.5.3 GET /v1/import/batches/{id} — 校验结果查询（补充）

响应同 5.5.2（轮询/复查）。

#### 5.5.4 GET /v1/import/batches/{id}/error-report — 错误清单下载（补充）

响应：CSV 文件流（行号/字段/原因）。

#### 5.5.5 POST /v1/import/batches/{id}/confirm — 确认入库

请求：`skip_failed`（bool，默认 false；**产品口径待确认**，PRD 4.7「可配置跳过」）。
行为：存在失败行且未配置跳过 → 40911 整批不入库；校验结果超 24h → 40912「校验结果已过期，请重新上传」；通过 → 整批事务入库，生成批次号，留痕（批次/范围/确认人）；skip_failed=true 时跳过行留痕。导入建档不逐单走审批（批量入口自身权限控制），关键字段后续变更仍走 4.6。
响应：`{batch_no, imported_rows, skipped_rows}`。用例：IMP-03, IMP-04, IMP-05, IMP-09（AC-11）。

### 5.6 查询与导出（QRY）

#### 5.6.1 GET /v1/column-config?view=stores — 列配置读取

响应：`{columns: [{field, visible, order}]}`（按用户持久化）。用例：QRY-03。

#### 5.6.2 PUT /v1/column-config — 列配置保存

请求：`{view, columns[]}`。再次读取一致。用例：QRY-03。

#### 5.6.3 POST /v1/exports/stores — 导出 Excel

请求：`{filters(同 4.4.1), columns?(缺省按用户列配置)}`。
行为：受数据权限约束；**列固定，未授权敏感列输出 `***` 而非跳列**（AC-12，修正原型 D-07）；结果 >5 万行 → 40001 提示缩小范围（异步导出 P1）；导出审计（人/时间/条件/条数/是否含敏感字段）。
响应：xlsx 文件流（合法可打开，行数与条件一致）。用例：QRY-05, QRY-06, QRY-07, QRY-09（AC-12）。

#### 5.6.4 GET /v1/search?keyword= — 全局搜索（补充，WBS FE2-11）

跨实体：门店/证照/变更单号。响应：`{stores: [...], licenses: [...], change_requests: [...]}`（每类≤8 条，受数据范围过滤）。

#### 5.6.5 GET /v1/dashboard/summary — 工作台汇总（补充，WBS FE3-03）

响应：`{store_total, by_status{}, expiring_licenses, compliance_abnormal, pending_approvals, recent_activities[]}`（PRD 1.3 指标监测，受数据范围过滤）。

#### 5.6.6 GET /v1/quality/report — 数据质量报表（补充，PRD 4.7 规则 5）

响应：`{field_completeness[], duplicate_count, abnormal_status_count}`。

### 5.7 通知（NTF）

| 接口 | 说明 | 用例 |
|------|------|------|
| GET /v1/notifications?read=&page= | `{list: Notification[], unread_count}`；审批结果/临期/超时提醒 | NTF-01、APP-15 |
| POST /v1/notifications/{id}/read | 已读生效，响应 `{unread_count}` | NTF-02 |

邮件渠道故障 → 站内兜底送达，失败进补发队列（内部机制，无接口）。用例：NTF-03。

### 5.8 审计（AUD）

| 接口 | 参数 | 响应 | 用例 |
|------|------|------|------|
| GET /v1/audit/logs | type/keyword/from/to/target/分页 | AuditLog[]（3.6）；类型筛选见 3.6 枚举 | AUD-01, AUD-06 |
| GET /v1/audit/field-snapshots | store_code/field/from/to/分页 | FieldSnapshot[]（字段/前值/后值/操作人/时间/IP/来源单据） | AUD-02（AC-04） |
| GET /v1/stores/{code}/timeline | type/from/to/分页 | 时间轴（与详情页同源，按时间/类型筛选） | AUD-03 |

**审计不可篡改**：不提供任何审计 UPDATE/DELETE 接口；DB 应用账号对审计表仅 INSERT/SELECT（AUD-04，配合 DBA 核查）。越权 40302 自动写 permission_denied（user/resource/action/ip）。留存 ≥3 年 [待确认 10.2 #11]。用例：AUD-04, AUD-05, AUD-06。

---

## 6. 接口定义（M3：分发 open-api / 对账差异；M4：历史迁移）

### 6.1 接入管理（admin 侧，OAPI）

| 接口 | 请求 | 响应/行为 | 用例 |
|------|------|----------|------|
| POST /v1/api-apps | `{name必填, authorized_field_sets[]必填, data_scope{brands[],cities[],statuses[]}, webhook_url?, rate_limit_qps?}` | `{id, client_id, client_secret}`；**secret 仅创建时返回** | OAPI-01 |
| GET /v1/api-apps | 分页 | ApiApp[]（不含 secret） | — |
| PATCH /v1/api-apps/{id} | `{authorized_field_sets?, data_scope?, webhook_url?, status?: ENABLED|DISABLED, rate_limit_qps?}` | 配置即时生效：后续查询仅返回授权字段；停用 → 40106 | OAPI-02, OAPI-05 |
| POST /v1/api-apps/{id}/reset-secret | — | `{client_secret}`（新值，旧值即时失效） | OAPI-01 补充 |
| GET /v1/api-apps/{id}/call-logs | from/to/分页 | `[{time, endpoint, store_codes[], result, ip}]`（谁/何时/查了哪些门店/结果） | OAPI-14 |
| GET /v1/api-apps/{id}/dead-letters | 分页 | `[{event_id, store_code, store_version, fail_reason, retry_count, last_attempt_at}]` | OAPI-16 |

### 6.2 只读查询与事件（open-api 侧，HMAC 鉴权）

#### 6.2.1 GET {{OPEN_BASE}}/v1/stores/{code} — 按主编码查询

响应：Store 的**授权字段子集**（未授权字段不出现，字段过滤而非报错）；编码不存在 → 40401；签名错误/凭证失效 → 40106。用例：OAPI-03, OAPI-04, OAPI-05, OAPI-06, OAPI-07（AC-22 基础）。

#### 6.2.2 GET {{OPEN_BASE}}/v1/stores?ext_system=&ext_code= — 按外部编码查询

响应：`{list: [Store授权子集]}`（映射命中 0 或 1 条）。用例：OAPI-08。

#### 6.2.3 GET {{OPEN_BASE}}/v1/stores/changes — 增量查询（≤7 天窗）

参数：`from`/`to`（datetime，必填，跨度 ≤7 天）、`cursor`。
响应：`{list: [{store_code, version, changed_fields[], changed_at, data(授权子集)}], next_cursor}`。
超限 → 40001「时间跨度超限，请分批查询」。用例：OAPI-09, OAPI-10（AC-22）。

#### 6.2.4 GET {{OPEN_BASE}}/v1/snapshots — 批量快照

参数：`brand`/`city`/`status`/`cursor`/`limit`（游标分页，契约决定）。
响应：`{list: [Store授权子集], next_cursor, snapshot_version}`；供下游初始化与全量对账。用例：OAPI-11。

#### 6.2.5 GET {{OPEN_BASE}}/v1/stores/{code}/summary — 证照/合同状态摘要（按需授权）

响应：`{license_summary{total,expiring,expired,missing_core[]}, contract_summary{active,expiring}}`；未授权 → 40306。用例：OAPI-12。

#### 6.2.6 GET {{OPEN_BASE}}/v1/events — 事件补偿拉取（≥30 天窗）

参数：`store_id`（可选）、`from_version`/`to_version`（可选）、`from`/`to`（时间窗，保留 ≥30 天）。
响应：`{events: [EventEnvelope]}` 按 store_version 升序；幂等键 `store_code + store_version`，下游按序应用、旧版本丢弃、重复幂等。用例：OAPI-15, OAPI-17（AC-30）。

#### 6.2.7 限流（横切）

默认 50 QPS/应用 [建议值，待确认]；超限 → 42901，恢复后可正常调用，应用间互不影响。用例：OAPI-13。

### 6.3 Webhook 事件投递契约（出站，架构 v1.0 Outbox 模式）

- 触发：门店档案/状态/证照/合同关键变更**生效事务内**写 outbox，worker（SKIP LOCKED）异步投递至应用 `webhook_url`。
- 请求：`POST <webhook_url>`，body = EventEnvelope（3.6）；头 `X-Event-Id`、`X-Timestamp`、`X-Signature = HEX(HMAC-SHA256(client_secret, body))`。
- 成功判定：HTTP 2xx；失败指数退避重试 **5 次**（建议间隔 1/5/15/60/300 分钟 [待确认]）→ 死信队列 + 告警；单应用故障不影响其他下游（AC-30）。
- 下游消费约定：按 `store_code + store_version` 幂等；version 单调，乱序/重复投递容忍（旧版本丢弃）。
- 迁移期抑制：迁移入库数据**不发变更事件**（suppress_events）；切换时发布 `migration.baseline`（全量快照 + baseline_version），回滚发布 `migration.rollback` 补偿事件。
- 用例：OAPI-16, OAPI-17、MIG-06, MIG-10, MIG-12（AC-22/30）。

### 6.4 对账与差异反馈（REC）

#### 6.4.1 POST {{OPEN_BASE}}/v1/recon/reports — 对账上报 API（下游推送，本系统不拉取）

| 请求字段 | 类型 | 必填 | 说明 |
|---------|------|------|------|
| report_date | date | 是 | 快照业务日 |
| mode | enum | 是 | DAILY_INCREMENT / WEEKLY_FULL |
| items | object[] | 是 | `[{store_code, name, status, address, room_count, ext_mappings[{system_code,ext_code}]}]`（比对范围：门店数/名称/状态/地址/房量/外部映射） |

响应：`{report_id, accepted_rows, rejected: [{row, reason}]}`；入暂存表。用例：REC-01。

#### 6.4.2 POST {{OPEN_BASE}}/v1/recon/snapshot-file — 文件模式上报（multipart）

标准模板 CSV/Excel；解析入暂存表，格式错误逐行报错。响应同 6.4.1。用例：REC-02。

#### 6.4.3 POST /v1/recon/jobs — 触发对账（admin，补充手动入口）

请求：`{mode: DAILY_INCREMENT|WEEKLY_FULL, report_id?}`。默认每日增量 + 每周全量 Job 自动执行。响应 `{job_id}`。用例：REC-03, REC-04。

#### 6.4.4 GET /v1/recon/diffs — 差异清单

参数：`job_id`/`app_id`/`status`/分页。响应：`[{diff_id, store_code, field, our_value, downstream_value, status}]`。用例：REC-03（AC-23）。

#### 6.4.5 GET /v1/recon/summary — 对账报表

参数：from/to。响应：`{consistency_rate, diff_total, closed, unclosed, closure_rate, by_app[], not_integrated[]}`；**未接入下游登记「未接入」，不纳入一致性承诺**，报表区分。用例：REC-08, REC-10。

#### 6.4.6 POST /v1/disputes（admin 页面）／ POST {{OPEN_BASE}}/v1/disputes（下游 API）— 差异反馈单

请求：`{diff_id必填, statement必填}`。响应：`{dispute_id, status: PENDING}`。用例：REC-05（AC-23）。

#### 6.4.7 GET /v1/disputes?status=&page= ／ GET /v1/disputes/{id} — 差异单查询

响应：Dispute `{id, diff_id, statement, status, conclusion, change_request_id?, submitted_by, submitted_at, resolved_by, resolved_at, history[]}`。

#### 6.4.8 POST /v1/disputes/{id}/resolve — 核实与闭环

| 请求字段 | 类型 | 必填 | 说明 |
|---------|------|------|------|
| conclusion | enum | 是 | OURS_ERROR（本系统错误）/ DOWNSTREAM_ERROR（下游错误） |
| change_request_id | string | OURS_ERROR 必填 | 关联修正变更单（**走 4.6 变更流程修正并发布事件**，不直改） |
| remark | string | 否 | 核实说明 |

行为：OURS_ERROR → CORRECTING，修正单生效后 CLOSED；DOWNSTREAM_ERROR → 通知下游修正 → NOTIFIED → CLOSED；闭环留痕纳入报表。超时未闭环 Job 升级至管理员 + 告警（无接口）。用例：REC-06, REC-07, REC-09（AC-23）。

### 6.5 历史迁移（MIG）

#### 6.5.1 GET /v1/migration/mapping-template — 映射模板下载

响应：模板文件（旧编码→主编码映射 + 字段映射表）。用例：MIG-01。

#### 6.5.2 POST /v1/migration/batches — 创建迁移批次（multipart）

请求：`source_name`（必填）、`file`（必填，走 5.5 两段式预校验口径）、字段映射配置。
响应：`{batch_id, batch_no(MI-yyyy-序列), status: VALIDATING}`。映射冲突（一码多店/一店多码）进入裁决清单，**不阻塞其他批次**。用例：MIG-01, MIG-02。

#### 6.5.3 GET /v1/migration/batches?status=&page= ／ GET /v1/migration/batches/{id}

响应：MigrationBatch（3.6）＋批次详情（行数/状态/签批记录/对账摘要/suppress_events=true）。

#### 6.5.4 GET /v1/migration/adjudications?batch_id=&status= — 人工裁决清单

响应：`[{id, type: ONE_CODE_MULTI_STORE|ONE_STORE_MULTI_CODE, old_codes[], candidates[{store_code,name,address}], status}]`。用例：MIG-02。

#### 6.5.5 POST /v1/migration/adjudications/{id} — 裁决提交

请求：`{resolution必填, target_store_code?(归并目标), remark}`。裁决结果+操作人留痕，映射按裁决归并。用例：MIG-03。

#### 6.5.6 POST /v1/migration/batches/{id}/sign-off — 批次双签

请求：`{signers: [user_id, user_id]}`（两位签批人：总部主数据负责人 + 业务负责人 [10.3 #16 待确认]）。签批记录与批次绑定、可审计。用例：MIG-04。

#### 6.5.7 POST /v1/migration/batches/{id}/confirm — 批次整体生效

前置：预校验通过 + 已双签（否则 40913）。行为：**豁免逐单审批**，批次整体生效；**事务内事件抑制**（不发变更事件）；批次留痕（批次号/范围/差异摘要/确认人）。响应：`{batch_no, imported_rows}`。用例：MIG-05, MIG-06。

#### 6.5.8 POST /v1/migration/reconcile {batch_id} ／ GET /v1/migration/reconcile?batch_id= — 迁移对账

响应：

| 字段 | 说明 |
|------|------|
| key_field_rate | 关键字段一致率（**仅由对账计算，无任何人工修改接口**，修正原型 D-08） |
| hard_constraints | `{code_unique_rate, one_store_one_file_rate}`（硬约束，不适用容差） |
| diffs[] | 差异明细 |
| parallel_gate | 进并行期判定：rate≥99.5% 且硬约束 100% → PASS，否则 FAIL（硬约束不满足判迁移失败） |
| switch_gate | 切换判定：rate=100% 且差异全闭环 且硬约束 100% |

用例：MIG-07, MIG-08（AC-24）。

#### 6.5.9 POST /v1/migration/batches/{id}/switch — 正式切换

闸门：已双签 + 一致率 100% + 差异 0 + 硬约束 100%；未达标 → 40913 返回 `failed_conditions[]`。
成功：批次 SWITCHED，发布 `migration.baseline` 事件（全量快照 + baseline_version），下游以快照重建；旧台账只读封存。用例：MIG-09, MIG-10（AC-28）。

#### 6.5.10 POST /v1/migration/batches/{id}/rollback — 批次回滚

| 请求字段 | 类型 | 必填 | 说明 |
|---------|------|------|------|
| reason | string | 是 | 回滚原因 |
| confirm_batch_no | string | 是 | **手输完整批次号**，不符 → 40914 |

行为：数据恢复至批次前；批次留痕保留并标记「随批次回滚作废」（不物理删除）；若发生在快照发布后 → 发布 `migration.rollback` 补偿事件，通知下游按补偿窗口重新拉取。用例：MIG-11, MIG-12（AC-29）。

---

## 7. 用例覆盖与评审清单

### 7.1 模块 → 文档章节映射（179 条全覆盖核对入口）

| 用例模块 | 条数 | 文档章节 | 用例模块 | 条数 | 文档章节 |
|---------|------|---------|---------|------|---------|
| AUTH | 12 | 4.1 | IMP | 10 | 5.5 |
| ORG | 6 | 4.2 | QRY | 9 | 4.4.1 / 5.6 |
| DIC | 5 | 4.3 | OAPI | 17 | 6.1~6.3 |
| STORE | 16 | 4.4 | REC | 10 | 6.4 |
| MAP | 6 | 4.5 | MIG | 12 | 6.5 |
| ATT | 6 | 4.6 | AUD | 6 | 5.8 |
| LIC | 13 | 5.1 | NTF | 3 | 5.7 |
| CON | 11 | 5.2 | COM | 10 | §1 通用约定（横切） |
| LIF | 12 | 5.3 | APP | 15 | 5.4 |

COM 横切映射：COM-01, COM-02→1.2/1.3；COM-03→1.6；COM-04, COM-05→1.3 field_errors；COM-06→40401；COM-07, COM-08→1.4；COM-09→1.5；COM-10→1.6。

### 7.2 本文档补充接口（179 条用例未覆盖，建议测试工程师补用例）

| 接口 | 来源依据 |
|------|---------|
| SSO login/callback、logout、短信验证码发送 | PRD 4.13（AUTH-05 仅断言降级行为） |
| 账号/角色/外部账号管理（4.1.8） | WBS BE1-05/06、FE1-04；测试账号矩阵准备依赖 |
| 证照作废单（5.1.4） | PRD 4.6 审批范围「证照作废」 |
| 合同检索 GET /v1/contracts（5.2.1） | 原型合同台账页 |
| 状态选项 GET /status-options（5.3.1） | 前端下拉数据源 |
| 导入结果轮询 / 错误清单下载（5.5.3/4） | 两段式异步校验与 AC-11 错误清单 |
| 全局搜索 / 工作台汇总 / 质量报表（5.6.4~6） | WBS FE2-11/FE3-03、PRD 4.7 规则 5 |
| 凭证重置 / 死信清单（6.1） | OAPI-01, OAPI-16 断言依赖 |
| 对账手动触发 / 报表（6.4.3/5） | REC-03, REC-08 断言依赖 |

### 7.3 契约评审建议流程

1. M1 首周评审本文档：逐条核对 179 条用例的错误码、枚举、校验规则（测试集即验收清单）。
2. 冻结后导出 OpenAPI 3.0 文件入仓库，前端按契约 Mock 先行（WBS 契约先行约束）；测试用例回填业务错误码预期。
3. M2/M3/M4 首周分别评审对应章节增量；字段字典冻结（D-03）后回填 StoreCreate/字典类型清单。

---

## 8. 【风险 & 待确认】

1. **本文档为契约评审稿 v1.0，未冻结**：路径沿用测试用例建议草案；评审通过后以 OpenAPI 文件为准，业务断言不变。
2. **字段字典未冻结（10.1 #5，D-03）**：StoreCreate 字段集为 PRD 4.1 示例分组，完整字段/字典类型清单/敏感字段范围冻结后回填；此前档案/证照/合同接口不可进入开发。
3. **主编码规则**：MD+8 位序列为建议值（10.1 #2 未拍板）；编码无语义、创建后不可改的约束已入契约。
4. **业务错误码体系为本稿新定义**：测试用例以「HTTP+语义」表达，冻结后需回填 179 条预期（测试待确认 #2 闭环）。
5. **建议值待评审确认**：签名 URL 时效 5 分钟、限流 50 QPS/应用、HMAC 时间偏移 ±5 分钟、Webhook 重试间隔序列、相似度算法阈值、登录失败锁定策略、附件格式白名单。
6. **契约决定项需产品/测试确认**：草稿不生成主编码（STORE-02）；权限变更实时生效（AUTH-10）；非法排序字段报错（COM-08）；快照游标分页（OAPI-11）；导入 skip_failed 产品口径（PRD 4.7「可配置」，IMP-09）。
7. **外部依赖 [待确认 D-05]**：SSO 协议、短信测试通道、HR 接口、试点下游 Webhook 接收端；未就绪按架构降级（本地账号先行、对账文件模式）。
8. **合同类型范围**（是否含物业，10.2 #8）、**核心证照清单**（10.1 #4）影响字典与开业前置校验参数。
9. **事件消费方式**（10.1 #1）：本稿按架构 v1.0 Outbox+Webhook+补偿拉取编写；若拍板改 MQ，仅 6.3 投递层调整，查询/事件结构不变。
10. **补充接口用例缺口**（§7.2）：建议测试工程师在 M1 契约评审前补齐，避免契约验收清单漏项。
11. **性能断言不在契约范围**：P95、导入 ≤5min、200 QPS 由 X-02 压测专项覆盖；契约仅定义功能语义。