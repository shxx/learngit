# API 接口出入参字段明细：酒店门店台账管理系统

**版本**：v1.0（契约评审稿配套明细）
**作者**：资深系统架构师-数字人
**日期**：2026-12-04
**依据**：《API 接口文档 v1.0》＋ PRD v1.2 ＋《接口自助化测试用例 v1.0》（179 条）
**定位**：把**每个业务接口的出入参字段逐一展开**，不再引用公共对象；供前端 Mock、后端 DTO 设计、测试断言直接逐字段消费。接口编号与《API 接口文档 v1.0》章节一致。

**阅读约定**

1. 入参表「位置」：path / query / body / header / form（multipart）。「必填」：是 / 否 / 条件（条件在说明中给出）。
2. 出参表为响应信封 `data` 内字段；信封固定为 `{code, message, data, trace_id}`，列表接口 `data = {list, total, page, size}`（下文仅展开 list 元素与附加字段）。
3. 类型：string / int / number / bool / date(yyyy-MM-dd) / datetime(ISO 8601) / enum / object / array / file。
4. 🔒=敏感字段：admin 端未授权返回 `"***"`；open-api 未授权字段不返回。★=关键字段：修改走变更审批。
5. 枚举取值直接写在字段说明中；字典受控字段标注 [字典]，完整字典冻结（D-03）后回填。
6. 全部写接口支持 header `Idempotency-Key`（UUID，24h 去重）；全部接口需 `Authorization: Bearer <token>`（open-api 为 HMAC 三头，见文末附录 A），下表不再重复。
7. 字段字典未冻结项以 PRD 4.1 示例分组为准，标注 [待确认]；冻结前不作为开发依据。

---

## 1. 认证与权限（AUTH）

### 1.1 POST /v1/auth/login — 内部本地账号登录

权限：匿名。用例：AUTH-01/02/03。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| account | body | string | 是 | 本地受控账号 |
| password | body | string | 是 | 密码；错误→40102；冻结账号→40103 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| login_token | string | 临时凭证，仅用于 MFA 第二步 |
| mfa_required | bool | 恒 true（本地账号强制 MFA） |
| user | object | `{id: string, name: string, roles: string[]}` |
| expires_in | int | login_token 有效秒数 |

### 1.2 POST /v1/auth/mfa — MFA 校验完成登录

权限：持 login_token。用例：AUTH-04。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| login_token | body | string | 是 | 1.1 返回的临时凭证 |
| mfa_code | body | string | 是 | 6 位数字动态码；错误→40104 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| token | string | 业务访问 token |
| expires_in | int | token 有效秒数 |
| user | object | `{id, name, roles[]}` |

### 1.3 GET /v1/auth/sso/login — SSO 登录入口

权限：匿名。用例：AUTH-05。SSO 故障→50301，无绕过路径。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| redirect_url | query | string | 否 | 登录成功后前端回跳地址（白名单校验） |

**出参**：HTTP 302 跳转集团 IdP（无 JSON body）。协议 [待确认 D-05]。

### 1.4 GET /v1/auth/sso/callback — SSO 回调

权限：匿名（IdP 回跳）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | query | string | 是 | IdP 授权码 |
| state | query | string | 是 | 防 CSRF 状态串 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| token | string | 业务访问 token |
| expires_in | int | 有效秒数 |
| user | object | `{id, name, roles[]}` |
| redirect_url | string | 前端回跳地址 |

### 1.5 POST /v1/auth/logout — 注销

**入参**：无 body（token 取自 header）。**出参（data）**：`{}`（当前 token 失效）。

### 1.6 GET /v1/auth/permissions — 权限元数据

权限：任一已登录账号。用例：AUTH-09/10。前端路由/按钮以此驱动。

**入参**：无。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| routes | array | 元素 `{path: string, name: string, permission: string}` 可见路由 |
| buttons | array[string] | 按钮级权限码 |
| data_scope | object | `{type: enum(ALL/REGION/CITY/STORE), org_ids: string[]}` |
| field_permissions | object | `{字段名: enum(FULL/MASKED/HIDDEN)}` 字段级授权 |
| roles | array[string] | 当前角色编码 |

### 1.7 POST /v1/ext-auth/sms-code — 外部账号短信验证码

权限：匿名（限流防轰炸）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| account | body | string | 是 | 外部账号；不存在/冻结不提示差异（防枚举） |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| expires_in | int | 验证码有效秒数（建议 300 [待确认]） |

### 1.8 POST /v1/ext-auth/login — 外部账号登录

权限：匿名。用例：AUTH-07/08（AC-26/31）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| account | body | string | 是 | 外部加盟店账号 |
| sms_code | body | string | 是 | 短信验证码；错误→40102；账号到期→40103 并记审计 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| token | string | 外部域 token（与内部域隔离） |
| expires_in | int | 有效秒数 |
| store_code | string | 绑定门店主编码（仅本店） |
| account_expire_at | datetime | 账号有效期截止 |

### 1.9 GET /v1/accounts — 内部账号列表（补充）

权限：总部管理员/系统管理员。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| keyword | query | string | 否 | 账号/姓名模糊 |
| status | query | enum | 否 | ACTIVE / FROZEN |
| page / size | query | int | 否 | 分页，默认 1 / 20 |

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 账号 ID |
| account | string | 登录账号 |
| name | string | 姓名 |
| status | enum | ACTIVE / FROZEN |
| roles | array[string] | 角色编码 |
| org_id | string | 归属组织节点 |
| source | enum | HR / LOCAL（HR 同步 / 本地受控） |
| last_login_at | datetime | 最近登录 |

### 1.10 PATCH /v1/accounts/{id}/status — 账号启停（补充）

权限：总部管理员。变更留痕；冻结即权限回收（AC-27 联动）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 账号 ID |
| status | body | enum | 是 | ACTIVE / FROZEN |
| reason | body | string | 是 | 操作原因（留痕） |

**出参（data）**：`{id: string, status: enum}`。

### 1.11 PATCH /v1/accounts/{id}/roles — 角色分配（补充）

权限：总部管理员。变更留痕。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 账号 ID |
| role_ids | body | array[string] | 是 | 角色 ID 全量覆盖 |

**出参（data）**：`{id: string, role_ids: string[]}`。

### 1.12 GET /v1/roles — 角色列表（补充）

权限：总部管理员。

**入参**：`page / size`（query，可选）。

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 角色 ID |
| name | string | 角色名称 |
| data_scope_type | enum | ALL / REGION / CITY / STORE |
| org_ids | array[string] | 授权组织节点（REGION/CITY 时） |
| function_permissions | array[string] | 功能权限码（查看/编辑/审批/导出/字典/删除等） |
| field_permissions | object | `{字段名: FULL/MASKED/HIDDEN}` |

### 1.13 POST /v1/roles — 新建角色（补充）

权限：总部管理员。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| name | body | string | 是 | 角色名称（唯一） |
| data_scope_type | body | enum | 是 | ALL / REGION / CITY / STORE |
| org_ids | body | array[string] | 条件 | REGION/CITY 时必填 |
| function_permissions | body | array[string] | 是 | 功能权限码 |
| field_permissions | body | object | 否 | 字段级授权，缺省按角色模板 |

**出参（data）**：同 1.12 list 元素。

### 1.14 PATCH /v1/roles/{id} — 修改角色（补充）

**入参**：`id`（path，必填）；body 同 1.13 全部可选。**出参（data）**：同 1.12 list 元素。权限变更实时生效（≤60s 缓存）。

### 1.15 GET /v1/ext-accounts — 外部账号列表（补充）

权限：总部管理员。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| store_code | query | string | 否 | 按门店过滤 |
| status | query | enum | 否 | ACTIVE / FROZEN / EXPIRED |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 外部账号 ID |
| account | string | 登录账号 |
| name | string | 姓名 |
| mobile 🔒 | string | 手机号（脱敏） |
| store_code | string | 绑定门店 |
| expire_at | datetime | 账号有效期 |
| status | enum | ACTIVE / FROZEN / EXPIRED（到期自动冻结） |
| allowed_fields | array[string] | 最小字段集白名单 |

### 1.16 POST /v1/ext-accounts — 开通外部账号（补充）

权限：总部管理员。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| store_code | body | string | 是 | 绑定门店（仅本店） |
| name | body | string | 是 | 姓名 |
| mobile | body | string | 是 | 手机号，11 位 |
| expire_at | body | datetime | 是 | 有效期截止（到期自动冻结，AC-31） |
| allowed_fields | body | array[string] | 是 | 最小字段集白名单 |

**出参（data）**：`{id: string, account: string}`。

### 1.17 PATCH /v1/ext-accounts/{id} — 外部账号冻结/续期（补充）

**入参**：`id`（path，必填）；body：`expire_at`（datetime，可选）、`status`（enum ACTIVE/FROZEN，可选）、`allowed_fields`（array，可选）。
**出参（data）**：同 1.15 list 元素。

---

## 2. 组织与 HR 同步（ORG）

### 2.1 GET /v1/orgs — 组织树查询

用例：ORG-02。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| tree | query | bool | 否 | 默认 true，返回三级树 |

**出参（data：节点数组，树形）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 节点 ID |
| name | string | 节点名称 |
| level | enum | REGION 大区 / CITY 城市 / STORE 门店 |
| parent_id | string | 父节点 ID（根为 null） |
| org_path | string | 组织路径（数据范围前缀过滤依据） |
| store_code | string | level=STORE 时的门店主编码 |
| children | array | 子节点（同结构递归） |

### 2.2 POST /v1/orgs — 创建组织节点

权限：总部管理员。用例：ORG-01/03。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| parent_id | body | string | 是 | 父节点（创建大区时为根） |
| name | body | string | 是 | 名称 |
| level | body | enum | 是 | REGION / CITY / STORE；最多三级、不成环，违反→40001 |

**出参（data）**：`{id: string, org_path: string}`。

### 2.3 PATCH /v1/orgs/{id} — 修改节点

**入参**：`id`（path，必填）；`name`（body，string，必填）。**出参（data）**：`{id, name}`。留痕。

### 2.4 DELETE /v1/orgs/{id} — 删除节点

用例：ORG-06。**入参**：`id`（path，必填）。**出参（data）**：`{}`。下挂门店→40910「请先移出门店」。

### 2.5 POST /v1/orgs/transfer-store — 门店划转

权限：总部管理员。用例：ORG-04（AC-25）。权限即时跟随新归属。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| store_code | body | string | 是 | 门店主编码 |
| to_org_id | body | string | 是 | 目标城市节点 |
| reason | body | string | 是 | 划转原因（留痕） |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| store_code | string | 门店主编码（不变） |
| org_path | string | 级联更新后的组织路径 |
| version | int | 门店版本 +1 |

### 2.6 GET /v1/hr/sync-conflicts — HR 同步冲突清单

用例：ORG-05。

**入参**：`status`（query，enum OPEN/RESOLVED，可选）、`page / size`。

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 冲突条目 ID |
| type | enum | ORG_DIFF 组织差异 / ACCOUNT_DIFF 账号差集 |
| hr_value | object | HR 侧值（结构随 type） |
| local_value | object | 本系统侧值 |
| detected_at | datetime | 发现时间 |
| status | enum | OPEN / RESOLVED |

### 2.7 POST /v1/hr/sync — 手动触发 HR 同步（补充）

权限：总部管理员。每日 Job 自动执行；离职差集自动冻结＋在途审批转交（AC-27，AUTH-12）。

**入参**：无 body。**出参（data）**：`{sync_id: string, status: enum(RUNNING/DONE/FAILED)}`。

---

## 3. 字典管理（DIC）

字典类型 type（path）∈ brand / business_mode / city / business_area / star_level / license_type / contract_type / ext_system [待确认：字典冻结 D-03]。维护仅总部管理员，否则 40301。

### 3.1 GET /v1/dicts/{type}/items — 字典项列表

用例：DIC-01。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| type | path | string | 是 | 字典类型 |
| include_disabled | query | bool | 否 | 默认 false 仅启用项 |

**出参（data：数组）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 字典项 ID |
| type | string | 字典类型 |
| code | string | 编码（类型内唯一） |
| name | string | 名称 |
| sort | int | 排序号 |
| status | enum | ENABLED / DISABLED |
| extra | object | 扩展属性：license_type 含 `{is_core: bool, conditional: string, region: string}`（地区扩展项） |

### 3.2 POST /v1/dicts/{type}/items — 新增字典项

用例：DIC-02/03/05。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| type | path | string | 是 | 字典类型 |
| code | body | string | 是 | 编码；重复→40909 |
| name | body | string | 是 | 名称 |
| sort | body | int | 否 | 排序号 |
| extra | body | object | 否 | 扩展属性（同 3.1） |

**出参（data）**：同 3.1 数组元素。缓存失效后其他会话可见。

### 3.3 PATCH /v1/dicts/{type}/items/{id} — 修改/停用字典项

用例：DIC-04。停用后不可新选，存量引用展示不受影响。

**入参**：`type`、`id`（path，必填）；body：`name`（string，可选）、`sort`（int，可选）、`status`（enum ENABLED/DISABLED，可选）。
**出参（data）**：同 3.1 数组元素。

---

## 4. 门店档案（STORE）

### 4.1 GET /v1/stores — 多条件检索

用例：STORE-15/16、QRY-01/02/08（AC-09）。从库；数据范围自动过滤。

**入参（全部 query）**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| keyword | string | 否 | 编码/名称/地址模糊 |
| code | string | 否 | 主编码精确 |
| name | string | 否 | 名称模糊 |
| brand | string | 否 | 品牌 [字典] |
| business_mode | enum | 否 | DIRECT 直营 / FRANCHISE 加盟 / MANAGED 管理输出 |
| region_org_id | string | 否 | 大区节点 |
| city_org_id | string | 否 | 城市节点 |
| status | enum | 否 | PREPARING/PENDING_OPEN/OPEN/RENOVATING/SUSPENDED/CLOSING/CLOSED/TERMINATED |
| license_status | enum | 否 | VALID/EXPIRING/EXPIRED/RENEWING/REVOKED（存在该状态证照的门店） |
| contract_expiry_from | date | 否 | 合同到期区间起 |
| contract_expiry_to | date | 否 | 合同到期区间止 |
| compliance_tag | string | 否 | LICENSE_EXPIRED/LICENSE_MISSING/LICENSE_RENEWING/CONTRACT_EXPIRED_NO_RENEWAL |
| page / size | int | 否 | 默认 1 / 20；size 1~200 |
| sort | string | 否 | `field,asc\|desc`，白名单校验，非法→40001 |

**出参（data）**：`{list, total, page, size, data_scope}`；`data_scope = {type, org_ids[], description: string(范围告知文案)}`。

**list 元素（StoreListItem）**

| 字段 | 类型 | 说明 |
|------|------|------|
| code | string | 主编码 |
| name | string | 门店名称 |
| brand_code | string | 品牌 [字典] |
| business_mode | enum | 经营模式 |
| region_org_id / city_org_id | string | 归属组织 |
| city_name | string | 城市名（展示冗余） |
| status | enum | 门店状态 |
| room_count | int | 客房数 |
| address | string | 详细地址 |
| manager_name | string | 店长姓名 |
| manager_phone 🔒 | string | 店长电话（未授权 `***`） |
| compliance_tags | array | `[{code, label}]` |
| version | int | 门店版本 |
| updated_at | datetime | 最近更新时间 |

### 4.2 POST /v1/stores/duplicate-check — 查重预检

用例：STORE-05（AC-02）。口径：地址+品牌+客房数相似度（阈值 [待确认]）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| address | body | string | 是 | 详细地址 |
| brand_code | body | string | 是 | 品牌 [字典] |
| room_count | body | int | 是 | 客房数 |
| name | body | string | 否 | 名称（辅助相似判断） |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| hit | bool | 是否命中相似 |
| similar_stores | array | 元素 `{code, name, address, brand_code, room_count, similarity: number(0~1)}`；提示「检测到 N 条相似门店，请核实是否重复建档」 |

### 4.3 POST /v1/stores — 建档 / 存草稿

用例：STORE-01~07（AC-01/02）。

**入参（body；★关键字段建档后修改走审批）**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name ★ | string | 是 | 门店名称 |
| brand_code ★ | string | 是 | 品牌 [字典] |
| business_mode ★ | enum | 是 | DIRECT / FRANCHISE / MANAGED |
| region_org_id ★ | string | 是 | 大区节点 |
| city_org_id ★ | string | 是 | 城市节点 |
| management_company ★ | string | 是 | 管理公司 |
| province | string | 是 | 省 [字典] |
| city | string | 是 | 市 [字典] |
| district | string | 是 | 区县 [字典] |
| address ★ | string | 是 | 详细地址 |
| longitude | number | 否 | 经度（地图选点 P1） |
| latitude | number | 否 | 纬度 |
| business_area | string | 否 | 商圈 [字典] |
| building_area | number | 否 | 建筑面积 ㎡，≥0 |
| room_count ★ | int | 是 | 客房数，>0 |
| meeting_room_count | int | 否 | 会议室数，≥0 |
| parking_count | int | 否 | 停车位，≥0 |
| opening_date | date | 否 | 开业日期 |
| star_level | string | 是 | 星级/档次 [字典] |
| customer_segment | string | 否 | 客群定位 |
| listing_date | date | 否 | 挂牌日期 |
| manager_name | string | 是 | 店长姓名 |
| manager_phone 🔒 | string | 是 | 店长电话，11 位数字 |
| owner_name ★ | string | 是 | 业主名称 |
| owner_phone ★🔒 | string | 否 | 业主联系方式 |
| owner_id_no 🔒 | string | 否 | 业主证件号（加密存储） |
| bank_account 🔒 | string | 否 | 银行账号（加密存储）[待确认字段字典] |
| license_no | string | 是 | 营业执照号 |
| credit_code | string | 是 | 统一社会信用代码，18 位格式校验 |
| draft | bool | 否 | true=草稿：不生成主编码、不执行完整必填（契约决定，产品确认） |
| dup_confirmed | bool | 条件 | 查重命中时必填 true（勾选「已核实非重复」），否则 40917 |
| confirm_remark | string | 条件 | dup_confirmed=true 时必填，核实说明写入审计 |

校验失败→40001（`field_errors` 逐字段定位）；并发同名同址→40901「该门店已被他人创建」。

**出参（data，201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| code | string | 主编码（建议 MD+8 位序列 [待确认 10.1 #2]；draft=true 时为 null） |
| version | int | 1 |
| status | enum | PREPARING 筹建中 |

### 4.4 GET /v1/stores/{code} — 门店详情

用例：STORE-14、QRY-04（AC-10）。

**入参**：`code`（path，string，必填）；不存在→40401；越权→40302。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| code | string | 主编码（创建后不可改） |
| name ★ | string | 门店名称 |
| former_names | array[string] | 曾用名（只读累积） |
| brand_code ★ | string | 品牌 |
| business_mode ★ | enum | 经营模式 |
| region_org_id ★ / city_org_id ★ | string | 归属组织 |
| org_path | string | 组织路径（只读） |
| management_company ★ | string | 管理公司 |
| province / city / district | string | 省市区 |
| address ★ | string | 详细地址 |
| longitude / latitude | number | 经纬度 |
| business_area | string | 商圈 |
| building_area | number | 建筑面积 |
| room_count ★ | int | 客房数 |
| meeting_room_count / parking_count | int | 会议室/停车位 |
| opening_date / listing_date | date | 开业/挂牌日期 |
| star_level | string | 星级 |
| customer_segment | string | 客群定位 |
| status | enum | 门店状态（只读，状态机维护） |
| manager_name | string | 店长姓名 |
| manager_phone 🔒 | string | 店长电话 |
| owner_name ★ | string | 业主名称 |
| owner_phone ★🔒 | string | 业主联系方式 |
| owner_id_no 🔒 | string | 业主证件号 |
| bank_account 🔒 | string | 银行账号 |
| license_no | string | 营业执照号 |
| credit_code | string | 统一社会信用代码 |
| compliance_tags | array | `[{code: string, label: string, since: datetime}]` |
| version | int | 门店版本 |
| draft | bool | 草稿标记 |
| license_summary | object | `{total: int, expiring: int, expired: int, missing_core: string[](缺失核心证照类型名)}` |
| contract_summary | object | `{active: int, expiring: int}` |
| ext_mappings | array | `[{id, system_code, ext_code}]` |
| allowed_status_targets | array | `[{to_status: enum, route: enum(DIRECT/APPROVAL), required_role: string, preconditions_met: bool, missing_items: string[]}]` |
| created_at / updated_at | datetime | 创建/更新时间 |
| created_by | string | 创建人 |

### 4.5 PATCH /v1/stores/{code} — 非关键字段直改

用例：STORE-08/09/10、LIF-07。主编码修改→40001；关键字段→40916；已关闭历史字段→40305。

**入参**：`code`（path，必填）；body 仅下列非关键字段（至少一项；清单随字典冻结 [待确认]）：

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| business_area | string | 否 | 商圈 [字典] |
| building_area | number | 否 | 建筑面积 |
| meeting_room_count | int | 否 | 会议室数 |
| parking_count | int | 否 | 停车位 |
| longitude / latitude | number | 否 | 经纬度 |
| star_level | string | 否 | 星级 [字典] |
| customer_segment | string | 否 | 客群定位 |
| manager_name | string | 否 | 店长姓名 |
| manager_phone 🔒 | string | 否 | 店长电话，11 位 |
| license_no | string | 否 | 营业执照号 |
| credit_code | string | 否 | 信用代码，18 位 |
| opening_date / listing_date | date | 否 | 开业/挂牌日期 |

**出参（data）**：`{version: int(+1)}`。字段快照留痕。

### 4.6 POST /v1/stores/{code}/logic-delete — 逻辑删除发起

权限：仅总部管理员。用例：STORE-11/12。

**入参**：`code`（path，必填）；`reason`（body，string，必填）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| change_request_id | string | LOGIC_DELETE 变更单号；审批通过后列表不可见，审计/历史保留，无物理删除 |

---

## 5. 外部编码映射（MAP）

### 5.1 GET /v1/stores/{code}/ext-mappings — 映射列表

**入参**：`code`（path，必填）。

**出参（data：数组）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 映射 ID |
| store_code | string | 门店主编码 |
| system_code | string | 外部系统 [字典 ext_system：PMS/CRS/FIN/FRANCHISE 等] |
| ext_code | string | 外部编码（同系统内全局唯一） |
| created_by | string | 创建人 |
| created_at / updated_at | datetime | 创建/更新时间 |

### 5.2 POST /v1/stores/{code}/ext-mappings — 新增映射

用例：MAP-01/02/03/06（AC-14）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| system_code | body | string | 是 | 外部系统 [字典]；未配置→40001 |
| ext_code | body | string | 是 | 外部编码；被占用→40902 |

**出参（data）**：同 5.1 数组元素。错误 40902 时 `data.occupied_store_code` 返回占用门店。

### 5.3 PATCH /v1/ext-mappings/{id} — 修改映射

用例：MAP-04。

**入参**：`id`（path，必填）；`ext_code`（body，string，必填）、`reason`（body，string，必填，留痕）。
**出参（data）**：同 5.1 数组元素。

### 5.4 DELETE /v1/ext-mappings/{id} — 删除映射

用例：MAP-05。**入参**：`id`（path，必填）、`reason`（query，string，必填）。**出参（data）**：`{}`。逻辑删除，历史保留。

---

## 6. 附件（ATT）

### 6.1 POST /v1/attachments — 上传（multipart）

用例：ATT-01/02/03。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| file | form | file | 是 | ≤10MB；按内容魔数校验（非扩展名）；白名单 pdf/jpg/png/xlsx/docx [待确认]；违反→40001「文件类型不支持或超过 10MB」 |
| biz_type | form | enum | 是 | license / contract / change_request / other |
| biz_id | form | string | 否 | 关联单据 ID（可后补） |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 附件 ID |
| file_name | string | 文件名 |
| size | int | 字节数 |
| content_type | string | 魔数识别的 MIME 类型 |
| biz_type | enum | 业务类型 |
| biz_id | string | 关联单据 |
| uploaded_by | string | 上传人 |
| uploaded_at | datetime | 上传时间 |

### 6.2 GET /v1/attachments/{id}/download-url — 签名下载

用例：ATT-04/05/06。

**入参**：`id`（path，必填）。无权限→40302；每次下载写审计。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| url | string | OSS 私有桶短时效签名 URL（默认 5 分钟 [待确认]） |
| expires_at | datetime | URL 失效时间 |

---

## 7. 证照台账（LIC）

### 7.1 GET /v1/stores/{code}/licenses — 门店证照列表

权限：门店可见角色。用例：LIC-01~03 后置查询、LIC-07~09 状态核对。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| status | query | enum | 否 | VALID / EXPIRING / EXPIRED / RENEWING / REVOKED |
| include_history | query | bool | 否 | 默认 false（仅活跃+近期历史）；true 返回全部历史记录 |
| page / size | query | int | 否 | 分页，默认 1 / 20 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 证照记录 ID |
| store_code | string | 所属门店主编码 |
| type_code | string | 证照类型 [字典 license_type]，含核心/条件核心属性、地区扩展项 [待确认 10.1 #4] |
| license_no | string | 证照编号 |
| issuing_authority | string | 发证机关 |
| issue_date | date | 发证日期 |
| validity_mode | enum | FIXED 固定期限 / PERMANENT 长期有效 / ANNUAL 年检类 |
| valid_from | date | 有效期起；FIXED 必填 |
| valid_to | date | 有效期止；FIXED 必填且≥起；PERMANENT 为 null |
| next_inspection_date | date | 下次年检日期；ANNUAL 必填，按年检周期计算临期/逾期 |
| status | enum | 只读，系统自动计算：VALID / EXPIRING / EXPIRED / RENEWING / REVOKED；不可人工修改 |
| is_active | bool | 只读，活跃记录标记（VALID/EXPIRING/RENEWING 之一为活跃；同店同类型同时刻仅一条） |
| renewal_in_progress | bool | 只读，换证单在途；临期清单高亮「换证办理中」 |
| days_left | int | 只读，剩余天数（PERMANENT 为 null；已过期为负数） |
| attachment_ids | string[] | 附件 ID 列表 |
| created_at | datetime | 创建时间 |
| updated_at | datetime | 更新时间 |

### 7.2 POST /v1/stores/{code}/licenses — 登记证照（新增直接生效）

权限：门店店长（本店）/城市运营及以上/法务。用例：LIC-01/02/03/04/05/06（AC-19）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| type_code | body | string | 是 | [字典 license_type]；未配置→40001 |
| license_no | body | string | 是 | 证照编号 |
| issuing_authority | body | string | 是 | 发证机关 |
| issue_date | body | date | 是 | 发证日期 |
| validity_mode | body | enum | 是 | FIXED / PERMANENT / ANNUAL |
| valid_from | body | date | 条件 | FIXED 必填 |
| valid_to | body | date | 条件 | FIXED 必填；止<起→40001「有效期止不能早于起始日期」；FIXED 缺止期→40001「请选择有效期模式或填写截止日期」；PERMANENT 必须置空 |
| next_inspection_date | body | date | 条件 | ANNUAL 必填 |
| attachment_ids | body | string[] | 否 | 附件 ID（先经 6.1 上传） |

阻断：同店同类型已有活跃记录→40903「该门店已存在有效营业执照，请走换证流程」（DB 活跃唯一约束）。

**出参（data，201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 证照记录 ID |
| store_code | string | 所属门店主编码 |
| type_code | string | 证照类型 [字典 license_type]，含核心/条件核心属性、地区扩展项 [待确认 10.1 #4] |
| license_no | string | 证照编号 |
| issuing_authority | string | 发证机关 |
| issue_date | date | 发证日期 |
| validity_mode | enum | FIXED 固定期限 / PERMANENT 长期有效 / ANNUAL 年检类 |
| valid_from | date | 有效期起；FIXED 必填 |
| valid_to | date | 有效期止；FIXED 必填且≥起；PERMANENT 为 null |
| next_inspection_date | date | 下次年检日期；ANNUAL 必填，按年检周期计算临期/逾期 |
| status | enum | 只读，系统自动计算：VALID / EXPIRING / EXPIRED / RENEWING / REVOKED；不可人工修改 |
| is_active | bool | 只读，活跃记录标记（VALID/EXPIRING/RENEWING 之一为活跃；同店同类型同时刻仅一条） |
| renewal_in_progress | bool | 只读，换证单在途；临期清单高亮「换证办理中」 |
| days_left | int | 只读，剩余天数（PERMANENT 为 null；已过期为负数） |
| attachment_ids | string[] | 附件 ID 列表 |
| created_at | datetime | 创建时间 |
| updated_at | datetime | 更新时间 |

> status 由系统按有效期模式计算：FIXED 距到期≤90 天为 EXPIRING，PERMANENT 恒 VALID，ANNUAL 按下次年检日计算。

### 7.3 POST /v1/stores/{code}/licenses/renewal — 发起换证变更单

权限：同 7.2。用例：LIC-07/08/09（AC-20；修正原型 D-02）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| old_license_id | body | string | 是 | 待作废的旧证 ID（须为该店活跃记录） |
| new_license.type_code | body | string | 是 | 新证类型 [字典]，通常与旧证同类型 |
| new_license.license_no | body | string | 是 | 新证编号 |
| new_license.issuing_authority | body | string | 是 | 发证机关 |
| new_license.issue_date | body | date | 是 | 发证日期 |
| new_license.validity_mode | body | enum | 是 | FIXED / PERMANENT / ANNUAL |
| new_license.valid_from | body | date | 条件 | FIXED 必填 |
| new_license.valid_to | body | date | 条件 | FIXED 必填，校验同 7.2 |
| new_license.next_inspection_date | body | date | 条件 | ANNUAL 必填 |
| new_license.attachment_ids | body | string[] | 否 | 新证附件 |
| reason | body | string | 是 | 换证原因 |
| attachment_ids | body | string[] | 否 | 变更单证明材料 |

行为：生成 LICENSE_RENEWAL 变更单（作旧+新证同单，LICENSE 字段集锁）；在途期间旧证仍活跃、renewal_in_progress=true；审批通过同一事务旧证置 REVOKED、新证生效（AC-20）；驳回旧证恢复原状态。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| change_request_id | string | 换证变更单号（后续走 10.4 approve / 10.5 reject） |

### 7.4 POST /v1/stores/{code}/licenses/{id}/revoke — 证照作废发起（补充）

权限：法务/城市运营及以上。依据：PRD 4.6 审批范围「证照作废」。用例未覆盖（API 文档 §7.2）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| id | path | string | 是 | 待作废证照 ID |
| reason | body | string | 是 | 作废原因 |
| attachment_ids | body | string[] | 否 | 证明材料 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| change_request_id | string | LICENSE_REVOKE 变更单号；审批通过后证照置 REVOKED |

### 7.5 PATCH /v1/stores/{code}/licenses/{id} — 证照信息更正

权限：同 7.2。用例：LIC-12。仅非状态字段；关键更正（有效期）走 LICENSE 字段集变更单 [评审确认粒度]。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| id | path | string | 是 | 证照 ID |
| license_no | body | string | 否 | 编号更正 |
| issuing_authority | body | string | 否 | 发证机关更正 |
| issue_date | body | date | 否 | 发证日期更正 |
| attachment_ids | body | string[] | 否 | 附件替换 |
| status | body | — | 禁止 | 请求携带 status→40001「证照状态由系统自动计算，不可人工修改」 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 证照记录 ID |
| store_code | string | 所属门店主编码 |
| type_code | string | 证照类型 [字典 license_type]，含核心/条件核心属性、地区扩展项 [待确认 10.1 #4] |
| license_no | string | 证照编号 |
| issuing_authority | string | 发证机关 |
| issue_date | date | 发证日期 |
| validity_mode | enum | FIXED 固定期限 / PERMANENT 长期有效 / ANNUAL 年检类 |
| valid_from | date | 有效期起；FIXED 必填 |
| valid_to | date | 有效期止；FIXED 必填且≥起；PERMANENT 为 null |
| next_inspection_date | date | 下次年检日期；ANNUAL 必填，按年检周期计算临期/逾期 |
| status | enum | 只读，系统自动计算：VALID / EXPIRING / EXPIRED / RENEWING / REVOKED；不可人工修改 |
| is_active | bool | 只读，活跃记录标记（VALID/EXPIRING/RENEWING 之一为活跃；同店同类型同时刻仅一条） |
| renewal_in_progress | bool | 只读，换证单在途；临期清单高亮「换证办理中」 |
| days_left | int | 只读，剩余天数（PERMANENT 为 null；已过期为负数） |
| attachment_ids | string[] | 附件 ID 列表 |
| created_at | datetime | 创建时间 |
| updated_at | datetime | 更新时间 |

### 7.6 GET /v1/licenses/expiring — 证照临期清单（90 天）

权限：按数据范围过滤。用例：LIC-10/11/13（AC-05/06）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| days | query | int | 否 | 临期窗口，默认 90 |
| store_code | query | string | 否 | 按门店筛选 |
| type_code | query | string | 否 | 按证照类型筛选 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 证照记录 ID |
| store_code | string | 所属门店主编码 |
| type_code | string | 证照类型 [字典 license_type]，含核心/条件核心属性、地区扩展项 [待确认 10.1 #4] |
| license_no | string | 证照编号 |
| issuing_authority | string | 发证机关 |
| issue_date | date | 发证日期 |
| validity_mode | enum | FIXED 固定期限 / PERMANENT 长期有效 / ANNUAL 年检类 |
| valid_from | date | 有效期起；FIXED 必填 |
| valid_to | date | 有效期止；FIXED 必填且≥起；PERMANENT 为 null |
| next_inspection_date | date | 下次年检日期；ANNUAL 必填，按年检周期计算临期/逾期 |
| status | enum | 只读，系统自动计算：VALID / EXPIRING / EXPIRED / RENEWING / REVOKED；不可人工修改 |
| is_active | bool | 只读，活跃记录标记（VALID/EXPIRING/RENEWING 之一为活跃；同店同类型同时刻仅一条） |
| renewal_in_progress | bool | 只读，换证单在途；临期清单高亮「换证办理中」 |
| days_left | int | 只读，剩余天数（PERMANENT 为 null；已过期为负数） |
| attachment_ids | string[] | 附件 ID 列表 |
| created_at | datetime | 创建时间 |
| updated_at | datetime | 更新时间 |
| store_name | string | 门店名称（列表展示用） |

口径：PERMANENT 不在列；年检类按下次年检日计算，逾期→EXPIRED 计入合规异常；证照过期→门店打 LICENSE_EXPIRED 标记，状态机状态不变（AC-06）。

---

## 8. 合同台账（CON）

### 8.1 GET /v1/contracts — 合同检索（补充，原型合同台账页）

权限：按数据范围过滤；租金按角色脱敏。用例未覆盖（API 文档 §7.2）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| keyword | query | string | 否 | 合同编号/签约主体模糊匹配 |
| type | query | enum | 否 | LEASE 租赁 / FRANCHISE 加盟 / MANAGE 管理输出 / OTHER 其他 [待确认是否含物业] |
| status | query | enum | 否 | ACTIVE / EXPIRING / EXPIRED / TERMINATED / RENEWED |
| store_code | query | string | 否 | 按门店筛选 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 合同 ID |
| store_code | string | 所属门店主编码 |
| contract_no | string | 合同编号，全局唯一（重复→40909） |
| type | enum | LEASE / FRANCHISE / MANAGE / OTHER |
| party_a | string | 签约主体 |
| party_b | string | 对方主体 |
| start_date | date | 合同起 |
| end_date | date | 合同止（≥起，倒置→40001） |
| amount_type | enum | RENT 租金 / FRANCHISE_FEE 加盟费 |
| rent_amount 🔒 | number | 首期金额；财务/法务/管理员明文，其他角色 `"***"` |
| escalation 🔒 | object | 结构化递增条款，子字段见下 4 行；未授权角色整体 `"***"` |
| escalation.period_years | int | 递增周期：每 N 年 |
| escalation.method | enum | FIXED_AMOUNT 固定金额 / PERCENTAGE 按百分比 |
| escalation.base | enum | FIRST_PERIOD 首期租金 / LAST_PERIOD 上期租金 |
| escalation.value | number | 递增额/百分比（如 5 表示 5%）；参数不完整→40001 |
| status | enum | 只读，按日期自动计算：ACTIVE / EXPIRING / EXPIRED / TERMINATED / RENEWED |
| renewal_status | string | 续约状态 |
| overlap_remark | string | 区间重叠说明（重叠时必填，留痕） |
| attachment_ids | string[] | 附件 ID 列表 |
| attachment_missing | bool | 只读，无附件标记（允许保存） |
| days_left | int | 只读，距到期剩余天数 |

### 8.2 GET /v1/stores/{code}/contracts — 门店合同列表

权限：门店可见角色。用例：CON-08/10 查询入口。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| status | query | enum | 否 | 同 8.1 status 枚举 |

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 合同 ID |
| store_code | string | 所属门店主编码 |
| contract_no | string | 合同编号，全局唯一（重复→40909） |
| type | enum | LEASE / FRANCHISE / MANAGE / OTHER |
| party_a | string | 签约主体 |
| party_b | string | 对方主体 |
| start_date | date | 合同起 |
| end_date | date | 合同止（≥起，倒置→40001） |
| amount_type | enum | RENT 租金 / FRANCHISE_FEE 加盟费 |
| rent_amount 🔒 | number | 首期金额；财务/法务/管理员明文，其他角色 `"***"` |
| escalation 🔒 | object | 结构化递增条款，子字段见下 4 行；未授权角色整体 `"***"` |
| escalation.period_years | int | 递增周期：每 N 年 |
| escalation.method | enum | FIXED_AMOUNT 固定金额 / PERCENTAGE 按百分比 |
| escalation.base | enum | FIRST_PERIOD 首期租金 / LAST_PERIOD 上期租金 |
| escalation.value | number | 递增额/百分比（如 5 表示 5%）；参数不完整→40001 |
| status | enum | 只读，按日期自动计算：ACTIVE / EXPIRING / EXPIRED / TERMINATED / RENEWED |
| renewal_status | string | 续约状态 |
| overlap_remark | string | 区间重叠说明（重叠时必填，留痕） |
| attachment_ids | string[] | 附件 ID 列表 |
| attachment_missing | bool | 只读，无附件标记（允许保存） |
| days_left | int | 只读，距到期剩余天数 |

### 8.3 POST /v1/stores/{code}/contracts — 新增合同

权限：法务/城市运营及以上。用例：CON-01/02/03/04/05/06/09（AC-32）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| contract_no | body | string | 是 | 全局唯一；重复→40909 |
| type | body | enum | 是 | LEASE / FRANCHISE / MANAGE / OTHER [字典 contract_type] |
| party_a | body | string | 是 | 签约主体 |
| party_b | body | string | 是 | 对方主体 |
| start_date | body | date | 是 | 合同起 |
| end_date | body | date | 是 | 合同止；倒置→40001 |
| amount_type | body | enum | 是 | RENT / FRANCHISE_FEE |
| rent_amount 🔒 | body | number | 是 | 首期金额（>0） |
| escalation.period_years | body | int | 条件 | 有递增时必填（≥1） |
| escalation.method | body | enum | 条件 | FIXED_AMOUNT / PERCENTAGE |
| escalation.base | body | enum | 条件 | FIRST_PERIOD / LAST_PERIOD |
| escalation.value | body | number | 条件 | 百分比方式缺 value→40001 |
| overlap_remark | body | string | 条件 | 与同店既有合同区间重叠时必填；缺失→40908（AC-32）；填写后可保存并留痕 |
| attachment_ids | body | string[] | 否 | 无附件允许保存，attachment_missing=true |

**出参（data，201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 合同 ID |
| store_code | string | 所属门店主编码 |
| contract_no | string | 合同编号，全局唯一（重复→40909） |
| type | enum | LEASE / FRANCHISE / MANAGE / OTHER |
| party_a | string | 签约主体 |
| party_b | string | 对方主体 |
| start_date | date | 合同起 |
| end_date | date | 合同止（≥起，倒置→40001） |
| amount_type | enum | RENT 租金 / FRANCHISE_FEE 加盟费 |
| rent_amount 🔒 | number | 首期金额；财务/法务/管理员明文，其他角色 `"***"` |
| escalation 🔒 | object | 结构化递增条款，子字段见下 4 行；未授权角色整体 `"***"` |
| escalation.period_years | int | 递增周期：每 N 年 |
| escalation.method | enum | FIXED_AMOUNT 固定金额 / PERCENTAGE 按百分比 |
| escalation.base | enum | FIRST_PERIOD 首期租金 / LAST_PERIOD 上期租金 |
| escalation.value | number | 递增额/百分比（如 5 表示 5%）；参数不完整→40001 |
| status | enum | 只读，按日期自动计算：ACTIVE / EXPIRING / EXPIRED / TERMINATED / RENEWED |
| renewal_status | string | 续约状态 |
| overlap_remark | string | 区间重叠说明（重叠时必填，留痕） |
| attachment_ids | string[] | 附件 ID 列表 |
| attachment_missing | bool | 只读，无附件标记（允许保存） |
| days_left | int | 只读，距到期剩余天数 |

> 合同关键金额后续修改走 CONTRACT 字段集变更单（10.2）。

### 8.4 GET /v1/contracts/{id} — 合同详情

权限：按数据范围；租金脱敏。用例：CON-08/10。

**入参**：`id`（path，string，必填）。不存在→40401。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 合同 ID |
| store_code | string | 所属门店主编码 |
| contract_no | string | 合同编号，全局唯一（重复→40909） |
| type | enum | LEASE / FRANCHISE / MANAGE / OTHER |
| party_a | string | 签约主体 |
| party_b | string | 对方主体 |
| start_date | date | 合同起 |
| end_date | date | 合同止（≥起，倒置→40001） |
| amount_type | enum | RENT 租金 / FRANCHISE_FEE 加盟费 |
| rent_amount 🔒 | number | 首期金额；财务/法务/管理员明文，其他角色 `"***"` |
| escalation 🔒 | object | 结构化递增条款，子字段见下 4 行；未授权角色整体 `"***"` |
| escalation.period_years | int | 递增周期：每 N 年 |
| escalation.method | enum | FIXED_AMOUNT 固定金额 / PERCENTAGE 按百分比 |
| escalation.base | enum | FIRST_PERIOD 首期租金 / LAST_PERIOD 上期租金 |
| escalation.value | number | 递增额/百分比（如 5 表示 5%）；参数不完整→40001 |
| status | enum | 只读，按日期自动计算：ACTIVE / EXPIRING / EXPIRED / TERMINATED / RENEWED |
| renewal_status | string | 续约状态 |
| overlap_remark | string | 区间重叠说明（重叠时必填，留痕） |
| attachment_ids | string[] | 附件 ID 列表 |
| attachment_missing | bool | 只读，无附件标记（允许保存） |
| days_left | int | 只读，距到期剩余天数 |

> rent_amount/escalation：财务/法务/管理员明文，其他角色 `"***"`。

### 8.5 GET /v1/contracts/{id}/rent-schedule — 按年度租金查询

权限：财务/法务/管理员（金额授权）。用例：CON-07（AC-21）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 合同 ID |
| year | query | int | 否 | 指定年度（如 2027）；缺省返回逐年列表 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| schedule | object[] | 逐年列表 `[{year: int, amount 🔒: number}]`；按结构化递增计算（如首期×(1+5%)^n，基准 FIRST_PERIOD/LAST_PERIOD 语义不同） |
| requested_year | int | 指定 year 时回显 |
| amount 🔒 | number | 指定 year 时该年金额；未授权角色 `"***"` |

### 8.6 GET /v1/contracts/expiring — 合同临期清单（180/90/30 天）

权限：按数据范围过滤。用例：CON-10/11。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| bucket | query | enum | 否 | 180 / 90 / 30（剩余天数区间）；缺省返回全部临期 |
| store_code | query | string | 否 | 按门店筛选 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 合同 ID |
| store_code | string | 所属门店主编码 |
| contract_no | string | 合同编号，全局唯一（重复→40909） |
| type | enum | LEASE / FRANCHISE / MANAGE / OTHER |
| party_a | string | 签约主体 |
| party_b | string | 对方主体 |
| start_date | date | 合同起 |
| end_date | date | 合同止（≥起，倒置→40001） |
| amount_type | enum | RENT 租金 / FRANCHISE_FEE 加盟费 |
| rent_amount 🔒 | number | 首期金额；财务/法务/管理员明文，其他角色 `"***"` |
| escalation 🔒 | object | 结构化递增条款，子字段见下 4 行；未授权角色整体 `"***"` |
| escalation.period_years | int | 递增周期：每 N 年 |
| escalation.method | enum | FIXED_AMOUNT 固定金额 / PERCENTAGE 按百分比 |
| escalation.base | enum | FIRST_PERIOD 首期租金 / LAST_PERIOD 上期租金 |
| escalation.value | number | 递增额/百分比（如 5 表示 5%）；参数不完整→40001 |
| status | enum | 只读，按日期自动计算：ACTIVE / EXPIRING / EXPIRED / TERMINATED / RENEWED |
| renewal_status | string | 续约状态 |
| overlap_remark | string | 区间重叠说明（重叠时必填，留痕） |
| attachment_ids | string[] | 附件 ID 列表 |
| attachment_missing | bool | 只读，无附件标记（允许保存） |
| days_left | int | 只读，距到期剩余天数 |

> 按 days_left 进入对应区间；status 自动计算不可人工改。

---

## 9. 生命周期与状态机（LIF）

### 9.1 GET /v1/stores/{code}/status-options — 合法流转选项（补充，前端下拉数据源）

权限：门店可见角色。用例未覆盖（API 文档 §7.2）。

**入参**：`code`（path，string，必填）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| current_status | enum | 当前状态：PREPARING / PENDING_OPEN / OPEN / RENOVATING / SUSPENDED / CLOSING / CLOSED / TERMINATED |
| targets | object[] | 合法下一状态列表（仅 PRD 4.5 状态机边；原型 D-01 多出的 7 条边不出现），子字段见下 |
| targets[].to_status | enum | 目标状态（同上枚举） |
| targets[].route | enum | DIRECT 直接流转 / APPROVAL 强审批（营业中→闭店中、闭店中→已关闭、重开、→已终止） |
| targets[].required_role | string | 最低操作角色（如 CITY_OPS / REGION_OPS / HQ_ADMIN） |
| targets[].preconditions_met | bool | 前置校验当前是否满足 |
| targets[].missing_items | string[] | 不满足时的缺失项清单（如「食品经营许可证」「生效合同」「客房数」） |

### 9.2 POST /v1/stores/{code}/status-transitions — 状态流转

权限：DIRECT 按 9.1 required_role（店长不可）；APPROVAL 生成变更单。用例：LIF-01/02/03/04/05/06/09/10（AC-07/08/13；修正原型 D-01/D-04/D-06）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| to_status | body | enum | 是 | 目标状态；非法边→40906（返回 allowed_targets）；TERMINATED 终态任意流转→40906 |
| reason | body | string | 是 | 变更原因；缺失→40001 |
| effective_date | body | date | 是 | 生效日期 |

**出参（data）— DIRECT 分支（200）**

| 字段 | 类型 | 说明 |
|------|------|------|
| version | int | 流转后门店版本（+1） |
| event_id | string | 生命周期事件 ID |

**出参（data）— APPROVAL 分支（201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| change_request_id | string | STATUS 字段集变更单号；未通过前状态不变；生效时刻主库重跑前置校验（40907） |

前置校验（进 OPEN）：核心证照齐全且在有效期内、合同生效（**已到期不算**）、客房数已填；不满足→40907 返回 `missing_items[]`。

### 9.3 GET /v1/stores/{code}/lifecycle-events — 生命周期时间轴

权限：门店可见角色。用例：LIF-11。**无删除接口**（事件不可删除）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| from / to | query | datetime | 否 | 时间范围筛选 |
| type | query | enum | 否 | STATUS_CHANGE / REMARK 等事件类型 |
| page / size | query | int | 否 | 分页；时间倒序 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 事件 ID |
| store_code | string | 门店主编码 |
| type | enum | STATUS_CHANGE 状态变更 / REMARK 备注 / 其他生命周期事件类型 |
| from_status | enum | 变更前状态（STATUS_CHANGE 时有值） |
| to_status | enum | 变更后状态（STATUS_CHANGE 时有值） |
| content | string | 事件内容/备注/原因 |
| operator | object | 操作人 `{user_id, name}` |
| effective_date | date | 生效日期 |
| occurred_at | datetime | 发生时间 |
| source_ref | string | 来源单据号（变更单/直接操作留痕引用） |

### 9.4 POST /v1/stores/{code}/lifecycle-events — 追加事件/备注

权限：门店可见角色；**已关闭门店允许追加**（PRD 4.5 规则 5），历史业务字段仍只读（40305）。用例：LIF-08。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| type | body | enum | 是 | 固定 REMARK（状态变更只能走 9.2） |
| content | body | string | 是 | 备注内容 |

**出参（data，201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 事件 ID |
| store_code | string | 门店主编码 |
| type | enum | REMARK |
| from_status | enum | null（备注无状态变化） |
| to_status | enum | null |
| content | string | 备注内容 |
| operator | object | `{user_id, name}` |
| effective_date | date | 生效日期（默认当日） |
| occurred_at | datetime | 发生时间 |
| source_ref | string | 来源引用 |

### 9.5 GET /v1/stores/{code}/tags — 合规异常标记

权限：门店可见角色。用例：LIF-12（AC-06）。标记与状态机正交，可多标记并存。

**入参**：`code`（path，string，必填）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| tags | object[] | 合规异常标记列表，子字段见下 |
| tags[].code | enum | LICENSE_EXPIRED 证照逾期 / LICENSE_MISSING 核心证照缺失 / LICENSE_RENEWING 换证办理中 / CONTRACT_EXPIRED_NO_RENEWAL 合同到期未续 |
| tags[].label | string | 中文标签 |
| tags[].since | datetime | 标记产生时间 |

---

## 10. 变更单与审批（APP）

### 10.1 GET /v1/change-requests — 审批工作台列表

权限：按 box 视图与数据范围。用例：APP-13。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| box | query | enum | 是 | todo 待办 / done 已办 / mine 我发起 |
| status | query | enum | 否 | PENDING / APPROVED / REJECTED / WITHDRAWN / CONFLICT / CANCELLED |
| store_code | query | string | 否 | 按门店筛选 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素，摘要字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 单号（CR-yyyy-序列） |
| store_code | string | 门店主编码 |
| store_name | string | 门店名称 |
| field_set | enum | BASIC / LICENSE / CONTRACT / STATUS |
| change_type | enum | FIELD / LICENSE_RENEWAL / LICENSE_REVOKE / STATUS / LOGIC_DELETE |
| status | enum | PENDING / APPROVED / REJECTED / WITHDRAWN / CONFLICT / CANCELLED |
| applicant | object | 发起人 `{user_id, name, org}` |
| approver | object | 当前审批人 `{user_id, name, org}` |
| reason | string | 整单变更原因 |
| timeout_flags | object | `{reminded_48h: bool, escalated_72h: bool}` |
| submitted_at | datetime | 提交时间 |

### 10.2 POST /v1/change-requests — 提交变更单

权限：按字段编辑权限。用例：APP-01/02/03/10、STORE-13（AC-03/15）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| store_code | body | string | 是 | 门店主编码 |
| field_set | body | enum | 是 | BASIC / LICENSE / CONTRACT / STATUS；同字段集在途→40904「该字段集有未完成变更单」（其他字段集不受影响） |
| change_type | body | enum | 否 | 默认 FIELD；LICENSE_RENEWAL/LICENSE_REVOKE 走 7.3/7.4，STATUS 走 9.2，LOGIC_DELETE 走 4.6 |
| items | body | object[] | 条件 | FIELD 必填；子字段见下 |
| items[].field | body | string | 是 | 变更字段名（★关键字段清单见 PRD 4.6） |
| items[].after | body | any | 是 | 新值；before 由服务端按 base_version 取快照，不接受客户端传入 |
| items[].reason | body | string | 否 | 字段级原因 |
| reason | body | string | 是 | 整单原因 |
| attachment_ids | body | string[] | 否 | 证明材料附件 |

行为：审批人解析（门店变更→城市运营、城市→大区、跨区→总部；无匹配兜底上级、最终兜底总部管理员），解析结果快照到 approver_chain；多层级字段同单按最高层级审批不拆单；换牌/管理方变更改 brand_code/management_company 等归属字段，主编码不变、不新建档案（STORE-13）。

**出参（data，201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 变更单号 |
| base_version | int | 提交时门店版本快照（生效时比对，不一致→40905） |
| approver | object | 解析出的审批人 `{user_id, name, org}` |

### 10.3 GET /v1/change-requests/{id} — 单据详情

权限：发起人/审批人/管理员/审计。用例：APP-14。

**入参**：`id`（path，string，必填）。

**出参（data，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 单号 |
| store_code | string | 门店主编码 |
| field_set | enum | BASIC / LICENSE / CONTRACT / STATUS |
| change_type | enum | FIELD / LICENSE_RENEWAL / LICENSE_REVOKE / STATUS / LOGIC_DELETE |
| items | object[] | FIELD 类字段级前后对比，子字段见下 |
| items[].field | string | 字段名 |
| items[].before | any | 变更前值（服务端快照） |
| items[].after | any | 变更后值 |
| items[].reason | string | 字段级原因 |
| payload | object | 非 FIELD 类载荷，按 change_type 取以下子字段集 |
| payload.old_license_id | string | LICENSE_RENEWAL：旧证 ID |
| payload.new_license | object | LICENSE_RENEWAL：新证信息，子字段＝type_code / license_no / issuing_authority / issue_date / validity_mode / valid_from / valid_to / next_inspection_date / attachment_ids（语义同 7.3） |
| payload.license_id | string | LICENSE_REVOKE：待作废证照 ID |
| payload.to_status | enum | STATUS：目标状态（9.1 枚举） |
| payload.effective_date | date | STATUS：生效日期 |
| payload.reason | string | LOGIC_DELETE / LICENSE_REVOKE：原因 |
| base_version | int | 提交时门店版本快照 |
| reason | string | 整单变更原因 |
| attachment_ids | string[] | 附件 |
| applicant | object | 发起人 `{user_id, name, org}` |
| approver | object | 当前审批人 `{user_id, name, org}` |
| approver_chain | object[] | 解析/委托/升级/转交链 `[{user: object, action: RESOLVED\|DELEGATED\|ESCALATED\|TRANSFERRED, at: datetime, reason: string}]` |
| status | enum | PENDING / APPROVED / REJECTED / WITHDRAWN / CONFLICT / CANCELLED |
| source | enum | MANUAL 手工 / API 接口 / MIGRATION 迁移 |
| opinion | string | 审批意见（通过时） |
| reject_reason | string | 驳回原因（驳回必填） |
| timeout_flags | object | 只读 `{reminded_48h: bool, escalated_72h: bool}` |
| submitted_at | datetime | 提交时间 |
| processed_at | datetime | 处理时间（未处理为 null） |

### 10.4 POST /v1/change-requests/{id}/approve — 审批通过

权限：当前审批人；自审→40303；72h 升级后原审批人→40304。用例：APP-04/05/09/12、LIF-06、LIC-08（AC-03/04/16/18/20）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 变更单号 |
| opinion | body | string | 否 | 审批意见 |

生效事务（同库同事务）：base_version 比对（不一致→40905，单据置 CONFLICT「冲突待重提」，锁保留）→ 状态类主库重跑前置校验（40907）→ 字段写回/换证原子作旧+新/状态流转 → version+1 → 审计快照 → outbox 事件。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| store_version | int | 生效后门店版本 |
| event_id | string | outbox 事件 ID（下游可经 15.12 拉取） |

### 10.5 POST /v1/change-requests/{id}/reject — 驳回

权限：当前审批人（同 10.4 限制）。用例：APP-06、LIC-09。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 变更单号 |
| reason | body | string | 是 | 驳回原因；缺失→40001 |

行为：原档案不变；换证单驳回旧证恢复原状态；释放字段集锁；通知发起人。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 单号 |
| status | enum | REJECTED |

### 10.6 POST /v1/change-requests/{id}/withdraw — 撤回

权限：仅**发起人**且审批人**处理前**；他人→40301。用例：APP-07。

**入参**：`id`（path，string，必填）。无 body。

行为：单据 WITHDRAWN 作废，不产生变更，释放字段集锁。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 单号 |
| status | enum | WITHDRAWN |

### 10.7 POST /v1/change-requests/{id}/delegate — 委托/改派

权限：当前审批人（委托）/管理员（改派）。用例：APP-08/11（AC-17）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 变更单号 |
| to_user_id | body | string | 是 | 新审批人；校验同权限，否则 40001 |
| reason | body | string | 否 | 委托原因 |

行为：新审批人待办可见、原审批人待办移除、approver_chain 追加 DELEGATED 留痕；审批人离职由 HR 同步自动转交上级（TRANSFERRED，AC-17）。超时机制为 Job（48h 提醒/72h 升级收权），无独立接口。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 单号 |
| approver | object | 新审批人 `{user_id, name, org}` |

---

## 11. 批量导入（IMP，两段式）

### 11.1 GET /v1/import/template — 模板下载

权限：导入权限角色。用例：IMP-10。

**入参**：无。

**出参**：xlsx 文件流（非 JSON 信封）；列与字段字典一致，字典冻结（D-03）后回填列清单。

### 11.2 POST /v1/import/batches — 上传＋预校验（multipart）

权限：总部管理员/授权导入角色。用例：IMP-01/02/06/07/08（AC-11）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| file | form | file | 是 | xlsx；≤20MB 且 ≤5000 行，超限→40001「单次最多 5000 行」；模板列缺失/错位→40002「模板格式不正确，请下载最新模板」 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| batch_id | string | 批次 ID |
| status | enum | VALIDATING 校验中（大文件异步）/ VALIDATED 校验完成 / FAILED 校验失败 |
| total_rows | int | 总行数 |
| success_rows | int | 预校验通过行数 |
| fail_rows | int | 失败行数 |
| errors | object[] | 逐行错误定位 `[{row: int, field: string, reason: string}]` |
| expires_at | datetime | 校验结果失效时间（校验完成+24h；过期确认→40912） |

### 11.3 GET /v1/import/batches/{id} — 校验结果查询（补充，轮询）

权限：批次发起人/管理员。用例未覆盖（API 文档 §7.2）。

**入参**：`id`（path，string，必填）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| batch_id | string | 批次 ID |
| status | enum | VALIDATING / VALIDATED / FAILED |
| total_rows | int | 总行数 |
| success_rows | int | 通过行数 |
| fail_rows | int | 失败行数 |
| errors | object[] | `[{row: int, field: string, reason: string}]` |
| expires_at | datetime | 校验结果失效时间（+24h） |

### 11.4 GET /v1/import/batches/{id}/error-report — 错误清单下载（补充）

权限：同 11.3。用例未覆盖（API 文档 §7.2）。

**入参**：`id`（path，string，必填）。

**出参**：CSV 文件流（非 JSON 信封），列：行号 / 字段 / 错误原因。

### 11.5 POST /v1/import/batches/{id}/confirm — 确认入库

权限：批次发起人/管理员。用例：IMP-03/04/05/09（AC-11）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 批次 ID |
| skip_failed | body | bool | 否 | 默认 false；存在失败行且未跳过→40911 整批不入库；true 时跳过行留痕 [产品口径待确认，PRD 4.7「可配置跳过」] |

行为：校验结果超 24h→40912「校验结果已过期，请重新上传」；通过→整批事务入库，生成批次号，批次级留痕（批次/范围/确认人）；导入建档不逐单走审批，关键字段后续变更仍走变更单。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| batch_no | string | 入库批次号 |
| imported_rows | int | 实际入库行数 |
| skipped_rows | int | 跳过行数（skip_failed=true 时） |

---

## 12. 查询与导出（QRY）

### 12.1 GET /v1/column-config — 列配置读取

权限：登录用户（按用户持久化）。用例：QRY-03。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| view | query | string | 是 | 视图标识，如 stores |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| columns | object[] | `[{field: string, visible: bool, order: int}]` |

### 12.2 PUT /v1/column-config — 列配置保存

权限：登录用户。用例：QRY-03。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| view | body | string | 是 | 视图标识 |
| columns | body | object[] | 是 | `[{field: string, visible: bool, order: int}]`；field 须在视图列白名单内 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| columns | object[] | 保存后的配置（再次读取一致） |

### 12.3 POST /v1/exports/stores — 导出 Excel

权限：导出权限＋数据范围。用例：QRY-05/06/07/09（AC-12；修正原型 D-07）。

**入参（body）**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| filters.keyword | body | string | 否 | 编码/名称/地址模糊 |
| filters.code | body | string | 否 | 主编码精确 |
| filters.name | body | string | 否 | 名称模糊 |
| filters.brand | body | string | 否 | 品牌 [字典] |
| filters.business_mode | body | enum | 否 | DIRECT / FRANCHISE / MANAGED |
| filters.region_org_id | body | string | 否 | 大区节点 |
| filters.city_org_id | body | string | 否 | 城市节点 |
| filters.status | body | enum | 否 | 门店状态 8 枚举（同 4.1） |
| filters.license_status | body | enum | 否 | VALID/EXPIRING/EXPIRED/RENEWING/REVOKED |
| filters.contract_expiry_from | body | date | 否 | 合同到期区间起 |
| filters.contract_expiry_to | body | date | 否 | 合同到期区间止 |
| filters.compliance_tag | body | string | 否 | 合规异常标记（同 4.1） |
| columns | body | string[] | 否 | 导出列；缺省按用户列配置（12.1） |

行为：结果 >5 万行→40001 提示缩小范围（异步导出 P1）；**列固定，未授权敏感列输出 `***` 而非跳列**；导出审计（人/时间/条件/条数/是否含敏感字段）。

**出参**：xlsx 文件流（非 JSON 信封）；行数与条件一致，敏感列按角色 `***`。

### 12.4 GET /v1/search — 全局搜索（补充，WBS FE2-11）

权限：登录用户，受数据范围过滤。用例未覆盖（API 文档 §7.2）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| keyword | query | string | 是 | 跨实体关键词（门店编码/名称、证照编号、变更单号） |

**出参（data）**（每类 ≤8 条；元素字段为建议最小集 [评审确认]）

| 字段 | 类型 | 说明 |
|------|------|------|
| stores | object[] | `[{code, name, status, city_name}]` |
| licenses | object[] | `[{id, store_code, store_name, type_code, license_no, status}]` |
| change_requests | object[] | `[{id, store_code, store_name, field_set, status}]` |

### 12.5 GET /v1/dashboard/summary — 工作台汇总（补充，WBS FE3-03）

权限：登录用户，受数据范围过滤。用例未覆盖（API 文档 §7.2）。

**入参**：无。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| store_total | int | 范围内门店总数 |
| by_status | object | 状态分布 `{PREPARING: int, PENDING_OPEN: int, OPEN: int, RENOVATING: int, SUSPENDED: int, CLOSING: int, CLOSED: int, TERMINATED: int}` |
| expiring_licenses | int | 临期证照数（90 天窗） |
| compliance_abnormal | int | 合规异常门店数 |
| pending_approvals | int | 我的待审批数 |
| recent_activities | object[] | 最近动态 `[{type, store_code, store_name, content, occurred_at}]`（条数上限 [评审确认]） |

### 12.6 GET /v1/quality/report — 数据质量报表（补充，PRD 4.7 规则 5）

权限：总部管理员/审计。用例未覆盖（API 文档 §7.2）。

**入参**：无（范围=全量或数据范围 [评审确认]）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| field_completeness | object[] | 字段完整率 `[{field: string, filled: int, total: int, rate: number}]` |
| duplicate_count | int | 疑似重复档案数（软阻断口径） |
| abnormal_status_count | int | 异常状态门店数 |

---

## 13. 通知（NTF）

### 13.1 GET /v1/notifications — 通知列表

权限：登录用户（仅本人）。用例：NTF-01、APP-15。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| read | query | bool | 否 | 已读/未读筛选 |
| page / size | query | int | 否 | 分页 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| list | object[] | 通知列表，子字段见下 |
| list[].id | string | 通知 ID |
| list[].type | enum | APPROVAL_RESULT 审批结果 / EXPIRY_WARN 临期提醒 / TIMEOUT_WARN 超时提醒 / SYSTEM 系统 |
| list[].title | string | 标题 |
| list[].content | string | 内容 |
| list[].link | string | 跳转链接（单据/门店详情） |
| list[].read | bool | 是否已读 |
| list[].created_at | datetime | 产生时间 |
| unread_count | int | 未读总数 |

渠道：P0 站内＋邮件；邮件故障→站内兜底，失败进补发队列（内部机制，无接口；NTF-03）。

### 13.2 POST /v1/notifications/{id}/read — 标记已读

权限：通知本人。用例：NTF-02。

**入参**：`id`（path，string，必填）。无 body。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| unread_count | int | 标记后未读总数 |

---

## 14. 审计（AUD）

> 审计不可篡改：不提供任何审计 UPDATE/DELETE 接口；DB 应用账号对审计表仅 INSERT/SELECT（AUD-04）。越权 40302 自动写 permission_denied。留存 ≥3 年 [待确认 10.2 #11]。

### 14.1 GET /v1/audit/logs — 操作日志查询

权限：审计/管理员（按数据范围）。用例：AUD-01/05/06。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| type | query | enum | 否 | login / create / edit / delete / approve / withdraw / delegate / import / export / permission_change / api_call / permission_denied / account_freeze |
| keyword | query | string | 否 | 操作人/目标模糊 |
| from / to | query | datetime | 否 | 时间范围 |
| target | query | string | 否 | 目标对象（门店编码/附件 ID 等） |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 日志 ID |
| type | enum | 操作类型（同上枚举） |
| operator | object | 操作人 `{user_id, name}` |
| time | datetime | 操作时间 |
| ip | string | 来源 IP |
| target | string | 目标对象标识 |
| detail | object | 操作详情（条件/条数/是否含敏感字段等，按 type 结构不同） |
| source_ref | string | 来源单据号 |

### 14.2 GET /v1/audit/field-snapshots — 字段级变更快照

权限：审计/管理员/门店可见角色（本店）。用例：AUD-02（AC-04）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| store_code | query | string | 否 | 按门店筛选 |
| field | query | string | 否 | 按字段筛选 |
| from / to | query | datetime | 否 | 时间范围 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 快照 ID |
| store_code | string | 门店主编码 |
| field | string | 变更字段名 |
| before | any | 变更前值（🔒敏感字段按角色脱敏） |
| after | any | 变更后值（同上） |
| operator | object | 操作人 `{user_id, name}` |
| time | datetime | 变更时间 |
| ip | string | 来源 IP |
| source_ref | string | 来源单据号（变更单/导入批次） |

### 14.3 GET /v1/stores/{code}/timeline — 门店变更历史时间轴

权限：门店可见角色。用例：AUD-03。与详情页同源，按时间/类型筛选。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| type | query | enum | 否 | STATUS_CHANGE / REMARK / FIELD_CHANGE 等 |
| from / to | query | datetime | 否 | 时间范围 |
| page / size | query | int | 否 | 分页；时间倒序 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 事件 ID |
| store_code | string | 门店主编码 |
| type | enum | 事件类型（同上） |
| from_status | enum | 变更前状态（状态类事件） |
| to_status | enum | 变更后状态（状态类事件） |
| content | string | 事件内容/字段变更摘要 |
| operator | object | `{user_id, name}` |
| effective_date | date | 生效日期 |
| occurred_at | datetime | 发生时间 |
| source_ref | string | 来源单据号 |

---

## 15. 主数据分发（OAPI：admin 接入管理 ＋ open-api 只读）

> open-api 侧（15.7~15.12）鉴权为 HMAC 三头（X-Client-Id / X-Timestamp / X-Signature，算法见附录 A），不用 Bearer token；签名错误/凭证失效/停用→40106；未授权字段/接口→40306；限流默认 50 QPS/应用 [建议值待确认]，超限→42901（OAPI-13）。**未授权字段不返回（字段过滤），区别于 admin 端 `***` 脱敏。**

### 15.1 POST /v1/api-apps — 创建接入应用

权限：总部管理员。用例：OAPI-01。

**入参（body）**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| name | body | string | 是 | 应用名称（如 PMS） |
| authorized_field_sets | body | string[] | 是 | 授权字段集（如 BASIC_PROFILE / STATUS / LICENSE_SUMMARY / CONTRACT_SUMMARY [清单评审冻结]） |
| data_scope.brands | body | string[] | 否 | 品牌范围；缺省全量 |
| data_scope.cities | body | string[] | 否 | 城市范围 |
| data_scope.statuses | body | enum[] | 否 | 门店状态范围 |
| webhook_url | body | string | 否 | 事件投递地址（HTTPS） |
| rate_limit_qps | body | int | 否 | 应用限流，默认 50 [待确认] |

**出参（data，201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 应用 ID |
| client_id | string | 应用凭证 ID |
| client_secret | string | **仅创建时返回一次**，此后不可查（重置走 15.4） |

### 15.2 GET /v1/api-apps — 接入应用列表

权限：总部管理员。

**入参**：`page / size`（query，int，否）。

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 应用 ID |
| name | string | 应用名称 |
| client_id | string | 凭证 ID（**不含 secret**） |
| authorized_field_sets | string[] | 授权字段集 |
| data_scope | object | `{brands: string[], cities: string[], statuses: enum[]}` |
| webhook_url | string | 事件投递地址 |
| rate_limit_qps | int | 限流值 |
| status | enum | ENABLED / DISABLED |
| created_at | datetime | 创建时间 |

### 15.3 PATCH /v1/api-apps/{id} — 修改接入配置

权限：总部管理员。用例：OAPI-02/05。配置即时生效：后续查询仅返回授权字段；停用→40106。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 应用 ID |
| authorized_field_sets | body | string[] | 否 | 授权字段集 |
| data_scope | body | object | 否 | `{brands[], cities[], statuses[]}` |
| webhook_url | body | string | 否 | 投递地址 |
| status | body | enum | 否 | ENABLED / DISABLED |
| rate_limit_qps | body | int | 否 | 限流值 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 应用 ID |
| name | string | 应用名称 |
| client_id | string | 凭证 ID（**不含 secret**） |
| authorized_field_sets | string[] | 授权字段集 |
| data_scope | object | `{brands: string[], cities: string[], statuses: enum[]}` |
| webhook_url | string | 事件投递地址 |
| rate_limit_qps | int | 限流值 |
| status | enum | ENABLED / DISABLED |
| created_at | datetime | 创建时间 |

> 不含 client_secret。

### 15.4 POST /v1/api-apps/{id}/reset-secret — 重置凭证（补充）

权限：总部管理员。用例：OAPI-01 补充断言。

**入参**：`id`（path，string，必填）。无 body。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| client_secret | string | 新 secret（仅此一次返回）；旧值即时失效 |

### 15.5 GET /v1/api-apps/{id}/call-logs — 调用日志

权限：总部管理员/审计。用例：OAPI-14。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 应用 ID |
| from / to | query | datetime | 否 | 时间范围 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| time | datetime | 调用时间 |
| endpoint | string | 接口路径 |
| store_codes | string[] | 本次查询涉及的门店（谁/何时/查了哪些门店） |
| result | enum | SUCCESS / DENIED / ERROR |
| ip | string | 调用方 IP |

### 15.6 GET /v1/api-apps/{id}/dead-letters — 死信清单

权限：总部管理员。用例：OAPI-16。

**入参**：`id`（path，必填）；`page / size`（query，否）。

**出参（data.list 元素）**

| 字段 | 类型 | 说明 |
|------|------|------|
| event_id | string | 事件 ID |
| store_code | string | 门店主编码 |
| store_version | int | 事件版本 |
| fail_reason | string | 最后一次失败原因 |
| retry_count | int | 已重试次数（上限 5） |
| last_attempt_at | datetime | 最后尝试时间 |

### 15.7 GET {{OPEN_BASE}}/v1/stores/{code} — 按主编码查询

鉴权：HMAC。用例：OAPI-03/04/05/06/07（AC-22 基础）。不存在→40401。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| code | path | string | 是 | 门店主编码 |
| X-Client-Id / X-Timestamp / X-Signature | header | string | 是 | HMAC 三头（附录 A） |

**出参（data）— Store 授权字段子集**（候选全集如下；**仅返回 authorized_field_sets 内字段，未授权字段不出现**；🔒 字段须显式授权）

| 字段 | 类型 | 说明 |
|------|------|------|
| code | string | 主编码 |
| name | string | 门店名称 |
| brand_code | string | 品牌 |
| business_mode | enum | DIRECT / FRANCHISE / MANAGED |
| region_org_id / city_org_id | string | 归属组织 |
| management_company | string | 管理公司 |
| province / city / district | string | 省市区 |
| address | string | 详细地址 |
| longitude / latitude | number | 经纬度 |
| business_area | string | 商圈 |
| building_area | number | 建筑面积 |
| room_count | int | 客房数 |
| meeting_room_count / parking_count | int | 会议室/停车位 |
| opening_date / listing_date | date | 开业/挂牌日期 |
| star_level | string | 星级 |
| customer_segment | string | 客群定位 |
| status | enum | 门店状态 8 枚举 |
| manager_name | string | 店长姓名 |
| manager_phone 🔒 | string | 店长电话（须显式授权） |
| license_no | string | 营业执照号 |
| credit_code | string | 统一社会信用代码 |
| ext_mappings | object[] | `[{system_code, ext_code}]` |
| version | int | 门店版本（单调递增，幂等键组成） |
| updated_at | datetime | 更新时间 |

### 15.8 GET {{OPEN_BASE}}/v1/stores — 按外部编码查询

鉴权：HMAC。用例：OAPI-08。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| ext_system | query | string | 是 | 外部系统编码 [字典 ext_system]（如 PMS） |
| ext_code | query | string | 是 | 外部编码 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| list | object[] | 映射命中 0 或 1 条；元素字段见下表（Store 授权子集） |

**list 元素（候选全集，仅返回授权字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| code | string | 主编码 |
| name | string | 门店名称 |
| brand_code | string | 品牌 |
| business_mode | enum | DIRECT / FRANCHISE / MANAGED |
| region_org_id / city_org_id | string | 归属组织 |
| management_company | string | 管理公司 |
| province / city / district | string | 省市区 |
| address | string | 详细地址 |
| longitude / latitude | number | 经纬度 |
| business_area | string | 商圈 |
| building_area | number | 建筑面积 |
| room_count | int | 客房数 |
| meeting_room_count / parking_count | int | 会议室/停车位 |
| opening_date / listing_date | date | 开业/挂牌日期 |
| star_level | string | 星级 |
| customer_segment | string | 客群定位 |
| status | enum | 门店状态 8 枚举 |
| manager_name | string | 店长姓名 |
| manager_phone 🔒 | string | 店长电话（须显式授权） |
| license_no | string | 营业执照号 |
| credit_code | string | 统一社会信用代码 |
| ext_mappings | object[] | `[{system_code, ext_code}]` |
| version | int | 门店版本（单调递增，幂等键组成） |
| updated_at | datetime | 更新时间 |

### 15.9 GET {{OPEN_BASE}}/v1/stores/changes — 增量查询（≤7 天窗）

鉴权：HMAC。用例：OAPI-09/10（AC-22）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| from | query | datetime | 是 | 增量窗起 |
| to | query | datetime | 是 | 增量窗止；跨度 >7 天→40001「时间跨度超限，请分批查询」 |
| cursor | query | string | 否 | 游标（上页 next_cursor） |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| list | object[] | 变更门店列表，子字段见下 |
| list[].store_code | string | 门店主编码 |
| list[].version | int | 变更后版本 |
| list[].changed_fields | string[] | 变更字段名列表 |
| list[].changed_at | datetime | 变更时间 |
| list[].data | object | 门店授权字段快照（15.7 候选全集的授权子集） |
| next_cursor | string | 下页游标；null 表示无更多 |

### 15.10 GET {{OPEN_BASE}}/v1/snapshots — 批量快照

鉴权：HMAC。用例：OAPI-11。供下游初始化与全量对账。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| brand | query | string | 否 | 品牌筛选 |
| city | query | string | 否 | 城市筛选 |
| status | query | enum | 否 | 门店状态筛选 |
| cursor | query | string | 否 | 游标 |
| limit | query | int | 否 | 单页条数（上限 [评审确认]） |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| list | object[] | 元素字段见下表（Store 授权子集） |
| next_cursor | string | 下页游标 |
| snapshot_version | string | 快照基线版本号（全量对账基准） |

**list 元素（候选全集，仅返回授权字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| code | string | 主编码 |
| name | string | 门店名称 |
| brand_code | string | 品牌 |
| business_mode | enum | DIRECT / FRANCHISE / MANAGED |
| region_org_id / city_org_id | string | 归属组织 |
| management_company | string | 管理公司 |
| province / city / district | string | 省市区 |
| address | string | 详细地址 |
| longitude / latitude | number | 经纬度 |
| business_area | string | 商圈 |
| building_area | number | 建筑面积 |
| room_count | int | 客房数 |
| meeting_room_count / parking_count | int | 会议室/停车位 |
| opening_date / listing_date | date | 开业/挂牌日期 |
| star_level | string | 星级 |
| customer_segment | string | 客群定位 |
| status | enum | 门店状态 8 枚举 |
| manager_name | string | 店长姓名 |
| manager_phone 🔒 | string | 店长电话（须显式授权） |
| license_no | string | 营业执照号 |
| credit_code | string | 统一社会信用代码 |
| ext_mappings | object[] | `[{system_code, ext_code}]` |
| version | int | 门店版本（单调递增，幂等键组成） |
| updated_at | datetime | 更新时间 |

### 15.11 GET {{OPEN_BASE}}/v1/stores/{code}/summary — 证照/合同状态摘要

鉴权：HMAC＋摘要字段集授权；未授权→40306。用例：OAPI-12。

**入参**：`code`（path，string，必填）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| license_summary.total | int | 证照总数 |
| license_summary.expiring | int | 临期数（90 天窗） |
| license_summary.expired | int | 已过期数 |
| license_summary.missing_core | string[] | 缺失核心证照类型名 |
| contract_summary.active | int | 生效中合同数 |
| contract_summary.expiring | int | 临期合同数 |

### 15.12 GET {{OPEN_BASE}}/v1/events — 事件补偿拉取（≥30 天窗）

鉴权：HMAC。用例：OAPI-15/17（AC-30）。幂等键 `store_code + store_version`；按序应用、旧版本丢弃、重复幂等。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| store_id | query | string | 否 | 按门店筛选（主编码） |
| from_version / to_version | query | int | 否 | 版本区间 |
| from / to | query | datetime | 否 | 时间窗（事件保留 ≥30 天） |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| events | object[] | EventEnvelope 列表，按 store_version 升序；子字段见下 |
| events[].event_id | string | 事件唯一 ID |
| events[].event_type | enum | store.created / store.updated / store.status_changed / license.created / license.renewed / license.revoked / contract.created / contract.updated / migration.baseline / migration.rollback |
| events[].store_code | string | 门店主编码 |
| events[].store_version | int | 门店版本（单调） |
| events[].changed_fields | string[] | 变更字段 |
| events[].occurred_at | datetime | 事件时间 |
| events[].data | object | 授权字段快照（15.7 候选全集的授权子集） |
| events[].baseline_version | string | 仅 migration.baseline：全量快照基线版本 |

### 15.13 Webhook 事件投递（出站：POST <应用 webhook_url>）

方向：本系统→下游。用例：OAPI-16/17、MIG-06/10/12（AC-22/30）。

**请求头**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| X-Event-Id | header | string | 是 | 事件 ID（下游幂等去重） |
| X-Timestamp | header | string | 是 | 毫秒时间戳 |
| X-Signature | header | string | 是 | `HEX(HMAC-SHA256(client_secret, body))` |

**请求 body（EventEnvelope，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| event_id | string | 事件唯一 ID |
| event_type | enum | 同 15.12 events[].event_type 10 枚举 |
| store_code | string | 门店主编码 |
| store_version | int | 门店版本 |
| changed_fields | string[] | 变更字段 |
| occurred_at | datetime | 事件时间 |
| data | object | 授权字段快照（按应用授权过滤） |
| baseline_version | string | 仅 migration.baseline |

投递约定：生效事务内写 outbox，worker 异步投递；成功判定 HTTP 2xx；失败指数退避重试 5 次（建议 1/5/15/60/300 分钟 [待确认]）→死信＋告警；单应用故障不影响其他下游；迁移期抑制变更事件（suppress_events），切换发 migration.baseline、回滚发 migration.rollback。

---

## 16. 对账与差异反馈（REC）

### 16.1 POST {{OPEN_BASE}}/v1/recon/reports — 对账上报 API（下游推送）

鉴权：HMAC。用例：REC-01。本系统**不主动拉取**下游。

**入参（body）**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| report_date | body | date | 是 | 快照业务日 |
| mode | body | enum | 是 | DAILY_INCREMENT 每日增量 / WEEKLY_FULL 每周全量 |
| items | body | object[] | 是 | 门店快照列表，子字段见下（比对范围：门店数/名称/状态/地址/房量/外部映射） |
| items[].store_code | body | string | 是 | 门店主编码 |
| items[].name | body | string | 是 | 下游侧门店名称 |
| items[].status | body | enum | 是 | 下游侧状态（映射到 8 枚举 [映射表待确认]） |
| items[].address | body | string | 是 | 下游侧地址 |
| items[].room_count | body | int | 是 | 下游侧房量 |
| items[].ext_mappings | body | object[] | 否 | `[{system_code: string, ext_code: string}]` |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| report_id | string | 上报批次 ID（入暂存表） |
| accepted_rows | int | 接收行数 |
| rejected | object[] | 拒收行 `[{row: int, reason: string}]` |

### 16.2 POST {{OPEN_BASE}}/v1/recon/snapshot-file — 文件模式上报（multipart）

鉴权：HMAC（body_hash 按 multipart 原始体计算 [契约确认]）。用例：REC-02。未接入 API 的下游降级通道。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| file | form | file | 是 | 标准模板 CSV/Excel；格式错误逐行报错 |
| report_date | form | date | 是 | 快照业务日 |
| mode | form | enum | 是 | DAILY_INCREMENT / WEEKLY_FULL |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| report_id | string | 上报批次 ID |
| accepted_rows | int | 接收行数 |
| rejected | object[] | `[{row: int, reason: string}]` |

### 16.3 POST /v1/recon/jobs — 触发对账（admin，补充手动入口）

权限：总部管理员。用例：REC-03/04。默认每日增量＋每周全量 Job 自动执行。

**入参（body）**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| mode | body | enum | 是 | DAILY_INCREMENT / WEEKLY_FULL |
| report_id | body | string | 否 | 指定上报批次；缺省取最新 |

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| job_id | string | 对账任务 ID |

### 16.4 GET /v1/recon/diffs — 差异清单

权限：总部管理员/下游负责人（按应用）。用例：REC-03（AC-23）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| job_id | query | string | 否 | 按对账任务筛选 |
| app_id | query | string | 否 | 按下游应用筛选 |
| status | query | enum | 否 | OPEN 未闭环 / CLOSED 已闭环 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| diff_id | string | 差异 ID |
| store_code | string | 门店主编码 |
| field | string | 差异字段（name/status/address/room_count/ext_mapping/count） |
| our_value | any | 本系统值 |
| downstream_value | any | 下游上报值 |
| status | enum | OPEN / CLOSED |

### 16.5 GET /v1/recon/summary — 对账报表

权限：总部管理员/审计。用例：REC-08/10。**未接入下游登记「未接入」，不纳入一致性承诺**。

**入参**：`from / to`（query，datetime，否）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| consistency_rate | number | 一致率（仅覆盖已接入对账下游） |
| diff_total | int | 差异总数 |
| closed | int | 已闭环数 |
| unclosed | int | 未闭环数 |
| closure_rate | number | 闭环率 |
| by_app | object[] | 分应用统计 `[{app_id, name, consistency_rate, diff_total, unclosed}]` |
| not_integrated | object[] | 未接入下游登记 `[{app_id, name}]` |

### 16.6 POST /v1/disputes（admin）／ POST {{OPEN_BASE}}/v1/disputes（下游 API）— 差异反馈单

权限：admin 页面＝管理员/下游负责人；open-api＝HMAC。用例：REC-05（AC-23）。

**入参（body）**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| diff_id | body | string | 是 | 关联差异 ID |
| statement | body | string | 是 | 差异陈述（下游认为的正确值与依据） |

**出参（data，201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| dispute_id | string | 差异单 ID |
| status | enum | PENDING |

### 16.7 GET /v1/disputes — 差异单列表

权限：管理员/审计。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| status | query | enum | 否 | PENDING / CORRECTING / NOTIFIED / CLOSED |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 差异单 ID |
| diff_id | string | 关联差异 ID |
| statement | string | 差异陈述 |
| status | enum | PENDING / CORRECTING / NOTIFIED / CLOSED |
| conclusion | enum | OURS_ERROR / DOWNSTREAM_ERROR（未核实为 null） |
| change_request_id | string | 关联修正变更单（OURS_ERROR 时） |
| submitted_by | object | 提交方 `{user_id 或 app_id, name}` |
| submitted_at | datetime | 提交时间 |
| resolved_by | object | 核实人 `{user_id, name}` |
| resolved_at | datetime | 闭环时间 |
| history | object[] | 处理留痕 `[{action, operator, at, remark}]` |

### 16.8 GET /v1/disputes/{id} — 差异单详情

权限：同 16.7＋提交方。

**入参**：`id`（path，string，必填）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 差异单 ID |
| diff_id | string | 关联差异 ID |
| statement | string | 差异陈述 |
| status | enum | PENDING / CORRECTING / NOTIFIED / CLOSED |
| conclusion | enum | OURS_ERROR / DOWNSTREAM_ERROR（未核实为 null） |
| change_request_id | string | 关联修正变更单（OURS_ERROR 时） |
| submitted_by | object | 提交方 `{user_id 或 app_id, name}` |
| submitted_at | datetime | 提交时间 |
| resolved_by | object | 核实人 `{user_id, name}` |
| resolved_at | datetime | 闭环时间 |
| history | object[] | 处理留痕 `[{action, operator, at, remark}]` |
| store_code | string | 门店主编码（冗余展示字段 [评审确认]） |

### 16.9 POST /v1/disputes/{id}/resolve — 核实与闭环

权限：总部主数据管理员。用例：REC-06/07/09（AC-23）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 差异单 ID |
| conclusion | body | enum | 是 | OURS_ERROR 本系统错误 / DOWNSTREAM_ERROR 下游错误 |
| change_request_id | body | string | 条件 | OURS_ERROR 必填；关联修正变更单（**走变更流程修正并发布事件，不直改**） |
| remark | body | string | 否 | 核实说明 |

行为：OURS_ERROR→CORRECTING，修正单生效后 CLOSED；DOWNSTREAM_ERROR→通知下游修正→NOTIFIED→CLOSED；闭环留痕纳入报表；超时未闭环 Job 升级至管理员＋告警（无接口）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 差异单 ID |
| status | enum | CORRECTING / NOTIFIED / CLOSED |

---

## 17. 历史数据迁移（MIG）

> 批次状态枚举 batch_status：VALIDATING 预校验中 / VALIDATED 校验通过 / SIGNED 已双签 / IMPORTED 已生效（并行期）/ PARALLEL 并行中 / SWITCHED 已切换 / ROLLED_BACK 已回滚 / FAILED 失败。迁移期**不发布变更事件**（suppress_events=true）；豁免逐单审批，以批次双签整体生效。

### 17.1 GET /v1/migration/mapping-template — 映射模板下载

权限：总部管理员。用例：MIG-01。

**入参**：无。

**出参**：模板文件流（旧编码→主编码映射表＋字段映射表；列清单随数据源盘点冻结 [待确认]）。

### 17.2 POST /v1/migration/batches — 创建迁移批次（multipart）

权限：总部管理员。用例：MIG-01/02。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| source_name | form | string | 是 | 存量来源名（区域 Excel/旧台账/PMS 导出/财务） |
| file | form | file | 是 | 数据文件；走 11.2 两段式预校验口径（≤20MB/≤5000 行） |
| field_mapping | form | object(JSON) | 是 | 字段映射配置（源列→目标字段）；模板列缺失→40002 |

行为：映射冲突（一码多店/一店多码）进入裁决清单（17.5），**不阻塞其他批次**。

**出参（data，201）**

| 字段 | 类型 | 说明 |
|------|------|------|
| batch_id | string | 批次 ID |
| batch_no | string | 批次号（MI-yyyy-序列） |
| status | enum | VALIDATING |

### 17.3 GET /v1/migration/batches — 迁移批次列表

权限：总部管理员/审计。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| status | query | enum | 否 | batch_status 8 枚举 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 批次 ID |
| batch_no | string | 批次号（MI-yyyy-序列） |
| source_name | string | 存量来源 |
| total_rows | int | 批次行数 |
| status | enum | VALIDATING / VALIDATED / SIGNED / IMPORTED / PARALLEL / SWITCHED / ROLLED_BACK / FAILED |
| sign_offs | object[] | 签批记录 `[{user: {user_id, name}, signed_at: datetime}]`（与批次绑定、可审计） |
| suppress_events | bool | 恒 true（迁移期事件抑制） |
| reconcile_summary | object | 对账摘要 `{key_field_rate: number, code_unique_rate: number, one_store_one_file_rate: number, diff_count: int}`（未对账为 null） |
| created_by | object | 创建人 `{user_id, name}` |
| created_at | datetime | 创建时间 |

### 17.4 GET /v1/migration/batches/{id} — 批次详情

权限：同 17.3。

**入参**：`id`（path，string，必填）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 批次 ID |
| batch_no | string | 批次号 |
| source_name | string | 存量来源 |
| total_rows | int | 批次行数 |
| status | enum | batch_status 8 枚举 |
| sign_offs | object[] | `[{user: {user_id, name}, signed_at: datetime}]` |
| suppress_events | bool | 恒 true |
| reconcile_summary | object | `{key_field_rate, code_unique_rate, one_store_one_file_rate, diff_count}` |
| created_by | object | `{user_id, name}` |
| created_at | datetime | 创建时间 |
| success_rows | int | 预校验通过行数 |
| fail_rows | int | 失败行数 |
| errors | object[] | 逐行错误 `[{row: int, field: string, reason: string}]` |
| adjudication_count | int | 待裁决映射冲突数 |
| rolled_back_mark | string | 回滚后留痕标记「随批次回滚作废」（不物理删除；未回滚为 null） |

### 17.5 GET /v1/migration/adjudications — 人工裁决清单

权限：总部管理员。用例：MIG-02。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| batch_id | query | string | 否 | 按批次筛选 |
| status | query | enum | 否 | PENDING 待裁决 / RESOLVED 已裁决 |
| page / size | query | int | 否 | 分页 |

**出参（data.list 元素，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 裁决项 ID |
| type | enum | ONE_CODE_MULTI_STORE 一码对多店 / ONE_STORE_MULTI_CODE 一店对多码 |
| old_codes | object[] | 冲突旧编码 `[{source_name, old_code}]` |
| candidates | object[] | 候选门店 `[{store_code, name, address}]` |
| status | enum | PENDING / RESOLVED |

### 17.6 POST /v1/migration/adjudications/{id} — 裁决提交

权限：总部管理员。用例：MIG-03。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 裁决项 ID |
| resolution | body | enum | 是 | MERGE 归并到既有门店 / CREATE_NEW 确认为新门店 / DISCARD 剔除该行 [枚举评审确认] |
| target_store_code | body | string | 条件 | MERGE 必填（归并目标主编码） |
| remark | body | string | 否 | 裁决说明 |

行为：裁决结果＋操作人留痕；映射按裁决归并。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 裁决项 ID |
| status | enum | RESOLVED |

### 17.7 POST /v1/migration/batches/{id}/sign-off — 批次双签

权限：两位签批人（总部主数据负责人＋业务负责人 [10.3 #16 待确认]）。用例：MIG-04。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 批次 ID |
| signers | body | string[] | 是 | 两位签批人 user_id（长度=2，角色校验） |

行为：签批记录与批次绑定、可审计；签署完成批次置 SIGNED。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 批次 ID |
| status | enum | SIGNED |
| sign_offs | object[] | `[{user: {user_id, name}, signed_at: datetime}]` |

### 17.8 POST /v1/migration/batches/{id}/confirm — 批次整体生效

权限：总部管理员。用例：MIG-05/06。

**入参**：`id`（path，string，必填）。无 body。

前置：预校验通过＋已双签，否则→40913（返回 failed_conditions[]）。行为：**豁免逐单审批**，批次整体生效；事务内事件抑制（不发变更事件）；批次级留痕（批次号/范围/差异摘要/确认人）。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| batch_no | string | 批次号 |
| imported_rows | int | 生效行数 |

### 17.9 POST /v1/migration/reconcile ／ GET /v1/migration/reconcile — 迁移对账

权限：总部管理员。用例：MIG-07/08（AC-24）。POST 触发重算，GET 查询最近结果。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| batch_id | body(POST) / query(GET) | string | 是 | 批次 ID |

**出参（data，全字段）**

| 字段 | 类型 | 说明 |
|------|------|------|
| key_field_rate | number | 关键字段一致率（**仅由对账计算，无任何人工修改接口**；修正原型 D-08） |
| hard_constraints.code_unique_rate | number | 编码唯一性（硬约束，须 100%，不适用容差） |
| hard_constraints.one_store_one_file_rate | number | 一店一档（硬约束，须 100%） |
| diffs | object[] | 差异明细 `[{store_code, field, source_value, migrated_value}]` |
| parallel_gate | enum | 进并行期判定：rate≥99.5% 且硬约束 100%→PASS，否则 FAIL（硬约束不满足判迁移失败） |
| switch_gate | enum | 切换判定：rate=100% 且差异全闭环 且硬约束 100%→PASS，否则 FAIL |

### 17.10 POST /v1/migration/batches/{id}/switch — 正式切换

权限：总部管理员＋业务负责人。用例：MIG-09/10（AC-28）。

**入参**：`id`（path，string，必填）。无 body。

闸门：已双签＋一致率 100%＋差异 0＋硬约束 100%；未达标→40913 返回 `failed_conditions[]`。成功：批次 SWITCHED，发布 migration.baseline 事件（全量快照＋baseline_version），下游以快照重建；旧台账只读封存。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| batch_no | string | 批次号 |
| status | enum | SWITCHED |
| baseline_version | string | 基线版本号 |
| event_id | string | migration.baseline 事件 ID |

### 17.11 POST /v1/migration/batches/{id}/rollback — 批次回滚

权限：总部管理员。用例：MIG-11/12（AC-29）。

**入参**

| 字段 | 位置 | 类型 | 必填 | 说明 |
|------|------|------|------|------|
| id | path | string | 是 | 批次 ID |
| reason | body | string | 是 | 回滚原因 |
| confirm_batch_no | body | string | 是 | **手输完整批次号**；不符→40914 |

行为：数据恢复至批次前；批次留痕保留并标记「随批次回滚作废」（不物理删除）；若发生在快照发布后→发布 migration.rollback 补偿事件，通知下游按补偿窗口重新拉取。

**出参（data）**

| 字段 | 类型 | 说明 |
|------|------|------|
| batch_no | string | 批次号 |
| status | enum | ROLLED_BACK |
| rollback_event_id | string | migration.rollback 事件 ID（快照未发布时为 null） |

---

## 附录 A：横切约定速查（全接口适用）

### A.1 请求头

| 头 | 适用 | 说明 |
|----|------|------|
| Authorization: Bearer <token> | admin 全部接口（登录类除外） | 过期/无效→40101（AUTH-06）；冻结→40103 |
| Idempotency-Key | admin 全部写接口 | UUID；24h 内同键重放返回首次结果（COM-09） |
| X-Client-Id | open-api 全部接口 | 应用凭证 ID |
| X-Timestamp | open-api 全部接口 | 毫秒时间戳；与服务端偏移 >±5 分钟→40106 |
| X-Signature | open-api 全部接口 | 见 A.2 |

### A.2 open-api HMAC 签名算法

```
timestamp   = 当前毫秒时间戳
body_hash   = SHA256(request_body)          # GET 无 body 时为空串 SHA256
string_to_sign = METHOD + "\n" + PATH + "\n" + timestamp + "\n" + body_hash
signature   = HEX(HMAC-SHA256(client_secret, string_to_sign))
```

### A.3 响应信封与分页

- 信封：`{code: int, message: string, data: object, trace_id: string}`；code=0 成功；业务错误码 5 位、前 3 位＝HTTP 状态（完整错误码表见《API 接口文档 v1.0》§2）。横切用例：COM-01/02。
- 40001 参数错误附 `data.field_errors: [{field, reason}]` 逐字段定位（COM-04/05）。
- 资源不存在→40401（COM-06）。
- 列表：`data = {list, total, page, size}`；page 从 1 起，size 1~200 默认 20；超范围页返回空 list＋正确 total；sort=`field,asc\|desc` 白名单校验，非法→40001（COM-07/08）。
- 时间：datetime＝ISO 8601；date＝yyyy-MM-dd。
- 脱敏：admin 端未授权敏感字段返回 `"***"`（详情/列表/导出一致）；open-api 未授权字段**不返回**（COM-03/10）。
- 外部账号调禁用接口（导出/跨店查询）→40302＋permission_denied 安全审计，不返回任何数据（AUTH-11，AC-26）。
- 阻断类响应不产生任何数据变更（version 不变、无审计业务写入、无事件）。

### A.4 门店状态机合法边（status-transitions / status-options 校验基准）

| 当前状态 | 合法目标 | 路径 |
|---------|---------|------|
| PREPARING 筹建中 | PENDING_OPEN 待开业 | DIRECT（城市运营及以上） |
| PREPARING | TERMINATED 已终止 | APPROVAL |
| PENDING_OPEN | OPEN 营业中 | DIRECT（区域运营及以上，前置校验） |
| PENDING_OPEN | TERMINATED | APPROVAL |
| OPEN | RENOVATING 改造中 | DIRECT（城市运营及以上） |
| OPEN | SUSPENDED 暂停营业 | DIRECT |
| OPEN | CLOSING 闭店中 | APPROVAL |
| RENOVATING | OPEN | DIRECT（复业） |
| SUSPENDED | OPEN | DIRECT（恢复） |
| CLOSING | CLOSED 已关闭 | APPROVAL |
| CLOSED | OPEN | APPROVAL（重开，前置校验） |
| TERMINATED | —（终态） | 无 |

> 原型 D-01 多出的 7 条边不在表内，接口不得放行（LIF-03）。

---

## 【风险 & 待确认】

| # | 事项 | 影响 | 决策方 |
|---|------|------|--------|
| 1 | 字段字典未冻结（D-03）：Store 全字段、字典类型清单、核心证照清单以 PRD 示例为准 | 冻结前本文字段表不作为开发依据；冻结后仅增补字段、不改语义 | 产品＋总部主数据 |
| 2 | 路径与字段命名为建议草案 | 契约冻结后替换路径/字段名，业务断言不变 | M1 契约评审 |
| 3 | open-api 授权字段集清单（BASIC_PROFILE 等）与 Store 候选全集的映射 | 决定 15.7~15.12 实际返回字段 | 架构＋下游集成方 |
| 4 | 草稿是否生成主编码、skip_failed 口径、权限缓存 ≤60s、签名 URL 时效、快照 limit 上限、重试间隔 | 本文已给建议默认值，评审拍板 | 产品＋研发 |
| 5 | SSO 协议、外部短信验证码测试通道、时间可控手段（48h/72h/24h/到期类用例） | 阻塞 AUTH/APP/IMP/LIC 部分用例自助执行 | 研发＋测试 |
| 6 | 对账上报下游状态枚举→本系统 8 枚举映射表；multipart 签名 body_hash 口径 | REC 模块联调前置 | 架构＋试点下游 |
| 7 | 迁移裁决 resolution 枚举、双签人角色、数据源字段映射表 | MIG 模块开发前置 | 产品＋业务负责人 |
| 8 | 全局搜索/工作台/质量报表元素字段为建议最小集 | 补充接口，需测试工程师补用例后评审 | 产品＋测试 |
| 9 | 等保级别、日志留存年限、敏感字段加密算法细节 | 安全建设成本与合规验收 | 安全评审 |

> 本文与《API 接口文档 v1.0》配套：文档管契约语义与错误码，本文管逐接口字段。两者字段如有出入，以评审冻结后的 OpenAPI 3.0 文件为唯一真源。