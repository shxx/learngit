/* eslint-disable */
/**
 * 本文件由 scripts/generate-api.mjs 从 openapi/openapi-v1.0.yaml 生成，禁止手工修改。
 * 契约基线：契约三件套 v1.0（2026-12-04 M0 冻结）；当前 116 operations / 68 schemas。
 */

export type ApiCode = number

export interface Envelope  /** 全接口统一响应信封 */
{
code: number; /** 0=成功；业务错误码 5 位、前 3 位＝HTTP 状态（详见 responses.Error 说明） */
message: string; /** 提示文案（PRD 已给文案引用原文，其余为建议文案 [评审定稿]） */
data?: unknown; /** 业务数据；40001 附 field_errors，40902 附 occupied_store_code，40906 附 allowed_targets，40907 附 missing_items，40913 附 failed_conditions，40917 附 similar_stores */
trace_id: string; /** 链路追踪 ID */
}

export interface PaginatedList  /** 列表接口 data 基础结构 {list, total, page, size}；page 从 1 起，size 1~200 默认 20 */
{
list: unknown[];
total: number; /** 总条数 */
page: number; /** 当前页码 */
size: number; /** 每页条数 */
}

export interface UserInfo  /** 用户基础信息 {id, name, roles[]} */
{
id?: string; /** 用户 ID */
name?: string; /** 姓名 */
roles?: string[]; /** 角色编码 */
}

export interface Operator  /** 操作人 {user_id, name} */
{
user_id?: string; /** 用户 ID */
name?: string; /** 姓名 */
}

export interface DataScope  /** 数据范围 {type, org_ids[]} */
{
type?: "ALL" | "REGION" | "CITY" | "STORE"; /** 范围类型 */
org_ids?: string[]; /** 授权组织节点（REGION/CITY 时） */
}

export interface OpenDataScope  /** open-api 应用数据范围 {brands[], cities[], statuses[]} */
{
brands?: string[]; /** 品牌范围；缺省全量 */
cities?: string[]; /** 城市范围 */
statuses?: StoreStatus[]; /** 门店状态范围 */
}

export type StoreStatus = "PREPARING" | "PENDING_OPEN" | "OPEN" | "RENOVATING" | "SUSPENDED" | "CLOSING" | "CLOSED" | "TERMINATED" /** 门店状态 8 枚举：PREPARING 筹建中 / PENDING_OPEN 待开业 / OPEN 营业中 / RENOVATING 改造中 / SUSPENDED 暂停营业 / CLOSING 闭店中 / CLOSED 已关闭 / TERMINATED 已终止 */

export type BusinessMode = "DIRECT" | "FRANCHISE" | "MANAGED" /** 经营模式：DIRECT 直营 / FRANCHISE 加盟 / MANAGED 管理输出 */

export type LicenseStatusEnum = "VALID" | "EXPIRING" | "EXPIRED" | "RENEWING" | "REVOKED" /** 证照状态（系统自动计算，不可人工修改）：VALID / EXPIRING / EXPIRED / RENEWING / REVOKED */

export type ValidityMode = "FIXED" | "PERMANENT" | "ANNUAL" /** 有效期模式：FIXED 固定期限 / PERMANENT 长期有效 / ANNUAL 年检类 */

export type ContractType = "LEASE" | "FRANCHISE" | "MANAGE" | "OTHER" /** 合同类型：LEASE 租赁 / FRANCHISE 加盟 / MANAGE 管理输出 / OTHER 其他 [待确认是否含物业]；[字典 contract_type] */

export type ChangeRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN" | "CONFLICT" | "CANCELLED" /** 变更单状态：PENDING / APPROVED / REJECTED / WITHDRAWN / CONFLICT / CANCELLED */

export type FieldSet = "BASIC" | "LICENSE" | "CONTRACT" | "STATUS" /** 字段集：BASIC / LICENSE / CONTRACT / STATUS */

export type DisputeStatus = "PENDING" | "CORRECTING" | "NOTIFIED" | "CLOSED" /** 差异单状态：PENDING / CORRECTING / NOTIFIED / CLOSED */

export type ReconMode = "DAILY_INCREMENT" | "WEEKLY_FULL" /** 对账模式：DAILY_INCREMENT 每日增量 / WEEKLY_FULL 每周全量 */

export type BatchStatusEnum = "VALIDATING" | "VALIDATED" | "SIGNED" | "IMPORTED" | "PARALLEL" | "SWITCHED" | "ROLLED_BACK" | "FAILED" /** 迁移批次状态 8 枚举：VALIDATING 预校验中 / VALIDATED 校验通过 / SIGNED 已双签 / IMPORTED 已生效（并行期）/ PARALLEL 并行中 / SWITCHED 已切换 / ROLLED_BACK 已回滚 / FAILED 失败 */

export type EventTypeEnum = "store.created" | "store.updated" | "store.status_changed" | "license.created" | "license.renewed" | "license.revoked" | "contract.created" | "contract.updated" | "migration.baseline" | "migration.rollback" /** 事件类型 10 枚举 */

export interface AccountListItem  /** 内部账号列表元素（1.9） */
{
id?: string; /** 账号 ID */
account?: string; /** 登录账号 */
name?: string; /** 姓名 */
status?: "ACTIVE" | "FROZEN";
roles?: string[]; /** 角色编码 */
org_id?: string; /** 归属组织节点 */
source?: "HR" | "LOCAL"; /** HR 同步 / 本地受控 */
last_login_at?: string; /** 最近登录 */
}

export interface RoleListItem  /** 角色对象（1.12/1.13/1.14 出参） */
{
id?: string; /** 角色 ID */
name?: string; /** 角色名称 */
data_scope_type?: "ALL" | "REGION" | "CITY" | "STORE";
org_ids?: string[]; /** 授权组织节点（REGION/CITY 时） */
function_permissions?: string[]; /** 功能权限码（查看/编辑/审批/导出/字典/删除等） */
field_permissions?: {
  [key: string]: "FULL" | "MASKED" | "HIDDEN";
  }; /** 字段级授权 {字段名: FULL/MASKED/HIDDEN} */
}

export interface ExtAccountListItem  /** 外部账号对象（1.15/1.17 出参） */
{
id?: string; /** 外部账号 ID */
account?: string; /** 登录账号 */
name?: string; /** 姓名 */
mobile?: string; /** 🔒手机号（脱敏，未授权 "***"） */
store_code?: string; /** 绑定门店 */
expire_at?: string; /** 账号有效期 */
status?: "ACTIVE" | "FROZEN" | "EXPIRED"; /** 到期自动冻结 */
allowed_fields?: string[]; /** 最小字段集白名单 */
}

export interface OrgNode  /** 组织节点（2.1，同结构递归） */
{
id?: string; /** 节点 ID */
name?: string; /** 节点名称 */
level?: "REGION" | "CITY" | "STORE"; /** 大区 / 城市 / 门店 */
parent_id?: string | null; /** 父节点 ID（根为 null） */
org_path?: string; /** 组织路径（数据范围前缀过滤依据） */
store_code?: string | null; /** level=STORE 时的门店主编码 */
children?: OrgNode[]; /** 子节点（同结构递归） */
}

export interface HrSyncConflictItem  /** HR 同步冲突条目（2.6） */
{
id?: string; /** 冲突条目 ID */
type?: "ORG_DIFF" | "ACCOUNT_DIFF"; /** 组织差异 / 账号差集 */
hr_value?: Record<string, unknown>; /** HR 侧值（结构随 type） */
local_value?: Record<string, unknown>; /** 本系统侧值 */
detected_at?: string; /** 发现时间 */
status?: "OPEN" | "RESOLVED";
}

export interface DictItem  /** 字典项（3.1/3.2/3.3 出参） */
{
id?: string; /** 字典项 ID */
type?: string; /** 字典类型 */
code?: string; /** 编码（类型内唯一） */
name?: string; /** 名称 */
sort?: number; /** 排序号 */
status?: "ENABLED" | "DISABLED";
extra?: Record<string, unknown>; /** 扩展属性：license_type 含 {is_core: bool, conditional: string, region: string}（地区扩展项） */
}

export interface ComplianceTag  /** 合规异常标记 */
{
code?: "LICENSE_EXPIRED" | "LICENSE_MISSING" | "LICENSE_RENEWING" | "CONTRACT_EXPIRED_NO_RENEWAL"; /** 标记编码 */
label?: string; /** 中文标签 */
since?: string; /** 标记产生时间（列表摘要元素可不返回） */
}

export interface StoreListItem  /** 门店列表元素（4.1） */
{
code?: string; /** 主编码 */
name?: string; /** 门店名称 */
brand_code?: string; /** 品牌 [字典] */
business_mode?: BusinessMode;
region_org_id?: string; /** 归属大区节点 */
city_org_id?: string; /** 归属城市节点 */
city_name?: string; /** 城市名（展示冗余） */
status?: StoreStatus;
room_count?: number; /** 客房数 */
address?: string; /** 详细地址 */
manager_name?: string; /** 店长姓名 */
manager_phone?: string; /** 🔒店长电话（未授权 "***"） */
compliance_tags?: ComplianceTag[]; /** 合规异常标记 */
version?: number; /** 门店版本 */
updated_at?: string; /** 最近更新时间 */
}

export interface SimilarStore  /** 相似门店（4.2） */
{
code?: string; /** 门店主编码 */
name?: string; /** 门店名称 */
address?: string; /** 详细地址 */
brand_code?: string; /** 品牌 */
room_count?: number; /** 客房数 */
similarity?: number; /** 相似度 0~1 */
}

export interface StatusOption  /** 合法流转选项（9.1 targets 元素；4.4 allowed_status_targets 同结构） */
{
to_status?: StoreStatus;
route?: "DIRECT" | "APPROVAL"; /** 直接流转 / 强审批 */
required_role?: string; /** 最低操作角色（如 CITY_OPS / REGION_OPS / HQ_ADMIN） */
preconditions_met?: boolean; /** 前置校验当前是否满足 */
missing_items?: string[]; /** 不满足时的缺失项清单（如「食品经营许可证」「生效合同」「客房数」） */
}

export interface LicenseSummary  /** 证照摘要（4.4 license_summary / 15.11） */
{
total?: number; /** 证照总数 */
expiring?: number; /** 临期数（90 天窗） */
expired?: number; /** 已过期数 */
missing_core?: string[]; /** 缺失核心证照类型名 */
}

export interface ContractSummary  /** 合同摘要（4.4 contract_summary / 15.11） */
{
active?: number; /** 生效中合同数 */
expiring?: number; /** 临期合同数 */
}

export interface ExtMapping  /** 外部编码映射（5.1/5.2/5.3 出参） */
{
id?: string; /** 映射 ID */
store_code?: string; /** 门店主编码 */
system_code?: string; /** 外部系统 [字典 ext_system：PMS/CRS/FIN/FRANCHISE 等] */
ext_code?: string; /** 外部编码（同系统内全局唯一） */
created_by?: string; /** 创建人 */
created_at?: string; /** 创建时间 */
updated_at?: string; /** 更新时间 */
}

export interface AttachmentInfo  /** 附件信息（6.1 出参） */
{
id?: string; /** 附件 ID */
file_name?: string; /** 文件名 */
size?: number; /** 字节数 */
content_type?: string; /** 魔数识别的 MIME 类型 */
biz_type?: "license" | "contract" | "change_request" | "other"; /** 业务类型 */
biz_id?: string; /** 关联单据 */
uploaded_by?: string; /** 上传人 */
uploaded_at?: string; /** 上传时间 */
}

export interface LicenseUpsert  /** 证照登记/换证新证载荷（7.3 new_license 子字段，语义同 7.2） */
{
type_code?: string; /** 新证类型 [字典]，通常与旧证同类型 */
license_no?: string; /** 新证编号 */
issuing_authority?: string; /** 发证机关 */
issue_date?: string; /** 发证日期 */
validity_mode?: ValidityMode;
valid_from?: string; /** 有效期起；FIXED 必填 */
valid_to?: string | null; /** 有效期止；FIXED 必填，校验同 7.2 */
next_inspection_date?: string | null; /** 下次年检日期；ANNUAL 必填 */
attachment_ids?: string[]; /** 新证附件 */
}

export interface LicenseRecord  /** 证照记录全字段（7.1/7.2/7.5 出参；7.6 追加 store_name） */
{
id?: string; /** 证照记录 ID */
store_code?: string; /** 所属门店主编码 */
type_code?: string; /** 证照类型 [字典 license_type]，含核心/条件核心属性、地区扩展项 [待确认 10.1 #4] */
license_no?: string; /** 证照编号 */
issuing_authority?: string; /** 发证机关 */
issue_date?: string; /** 发证日期 */
validity_mode?: ValidityMode;
valid_from?: string | null; /** 有效期起；FIXED 必填 */
valid_to?: string | null; /** 有效期止；FIXED 必填且≥起；PERMANENT 为 null */
next_inspection_date?: string | null; /** 下次年检日期；ANNUAL 必填，按年检周期计算临期/逾期 */
status?: LicenseStatusEnum;
is_active?: boolean; /** 只读，活跃记录标记（VALID/EXPIRING/RENEWING 之一为活跃；同店同类型同时刻仅一条） */
renewal_in_progress?: boolean; /** 只读，换证单在途；临期清单高亮「换证办理中」 */
days_left?: number | null; /** 只读，剩余天数（PERMANENT 为 null；已过期为负数） */
attachment_ids?: string[];
created_at?: string; /** 创建时间 */
updated_at?: string; /** 更新时间 */
}

export interface EscalationClause  /** 结构化递增条款（🔒未授权角色整体 "***"）；参数不完整→40001 */
{
period_years?: number; /** 递增周期：每 N 年（≥1，有递增时必填） */
method?: "FIXED_AMOUNT" | "PERCENTAGE"; /** 固定金额 / 按百分比 */
base?: "FIRST_PERIOD" | "LAST_PERIOD"; /** 首期租金 / 上期租金 */
value?: number; /** 递增额/百分比（如 5 表示 5%）；百分比方式缺 value→40001 */
}

export interface ContractRecord  /** 合同全字段（8.1/8.2/8.3/8.4/8.6 出参）；rent_amount/escalation 财务/法务/管理员明文，其他角色 "***" */
{
id?: string; /** 合同 ID */
store_code?: string; /** 所属门店主编码 */
contract_no?: string; /** 合同编号，全局唯一（重复→40909） */
type?: ContractType;
party_a?: string; /** 签约主体 */
party_b?: string; /** 对方主体 */
start_date?: string; /** 合同起 */
end_date?: string; /** 合同止（≥起，倒置→40001） */
amount_type?: "RENT" | "FRANCHISE_FEE"; /** 租金 / 加盟费 */
rent_amount?: number; /** 🔒首期金额；财务/法务/管理员明文，其他角色 "***" */
escalation?: EscalationClause;
status?: "ACTIVE" | "EXPIRING" | "EXPIRED" | "TERMINATED" | "RENEWED"; /** 只读，按日期自动计算 */
renewal_status?: string; /** 续约状态 */
overlap_remark?: string; /** 区间重叠说明（重叠时必填，留痕） */
attachment_ids?: string[];
attachment_missing?: boolean; /** 只读，无附件标记（允许保存） */
days_left?: number; /** 只读，距到期剩余天数 */
}

export interface LifecycleEvent  /** 生命周期事件（9.3/9.4 出参；14.3 时间轴同结构） */
{
id?: string; /** 事件 ID */
store_code?: string; /** 门店主编码 */
type?: string; /** 事件类型（STATUS_CHANGE 状态变更 / REMARK 备注 / FIELD_CHANGE 等） */
from_status?: string | null; /** 变更前状态（STATUS_CHANGE 时有值；备注为 null） */
to_status?: string | null; /** 变更后状态（STATUS_CHANGE 时有值；备注为 null） */
content?: string; /** 事件内容/备注/原因 */
operator?: Operator;
effective_date?: string; /** 生效日期（备注默认当日） */
occurred_at?: string; /** 发生时间 */
source_ref?: string; /** 来源单据号（变更单/直接操作留痕引用） */
}

export interface StoreDetail  /** 门店详情全字段（4.4）；★关键字段修改走变更审批；主编码创建后不可改 */
{
code?: string; /** 主编码（创建后不可改） */
name?: string; /** ★门店名称 */
former_names?: string[]; /** 曾用名（只读累积） */
brand_code?: string; /** ★品牌 */
business_mode?: BusinessMode;
region_org_id?: string; /** ★归属大区节点 */
city_org_id?: string; /** ★归属城市节点 */
org_path?: string; /** 组织路径（只读） */
management_company?: string; /** ★管理公司 */
province?: string; /** 省 */
city?: string; /** 市 */
district?: string; /** 区县 */
address?: string; /** ★详细地址 */
longitude?: number | null; /** 经度 */
latitude?: number | null; /** 纬度 */
business_area?: string | null; /** 商圈 */
building_area?: number | null; /** 建筑面积 */
room_count?: number; /** ★客房数 */
meeting_room_count?: number | null; /** 会议室数 */
parking_count?: number | null; /** 停车位数 */
opening_date?: string | null; /** 开业日期 */
listing_date?: string | null; /** 挂牌日期 */
star_level?: string; /** 星级 */
customer_segment?: string | null; /** 客群定位 */
status?: StoreStatus;
manager_name?: string; /** 店长姓名 */
manager_phone?: string; /** 🔒店长电话 */
owner_name?: string; /** ★业主名称 */
owner_phone?: string | null; /** ★🔒业主联系方式 */
owner_id_no?: string | null; /** 🔒业主证件号 */
bank_account?: string | null; /** 🔒银行账号 */
license_no?: string; /** 营业执照号 */
credit_code?: string; /** 统一社会信用代码 */
compliance_tags?: ComplianceTag[];
version?: number; /** 门店版本 */
draft?: boolean; /** 草稿标记 */
license_summary?: LicenseSummary;
contract_summary?: ContractSummary;
ext_mappings?: {
  id?: string;
  system_code?: string;
  ext_code?: string;
  }[]; /** 外部编码映射摘要 */
allowed_status_targets?: StatusOption[]; /** 合法下一状态（同 9.1） */
created_at?: string; /** 创建时间 */
updated_at?: string; /** 更新时间 */
created_by?: string; /** 创建人 */
}

export interface ChangeRequestItem  /** 变更单字段级变更项（10.2 items 元素；10.3 同结构加 before） */
{
field?: string; /** 变更字段名（★关键字段清单见 PRD 4.6） */
after?: unknown; /** 新值；before 由服务端按 base_version 取快照，不接受客户端传入 */
reason?: string; /** 字段级原因 */
}

export interface ApproverRef  /** 审批人/发起人引用 {user_id, name, org} */
{
user_id?: string; /** 用户 ID */
name?: string; /** 姓名 */
org?: string; /** 归属组织 */
}

export interface ChangeRequestSummary  /** 变更单摘要（10.1 list 元素） */
{
id?: string; /** 单号（CR-yyyy-序列） */
store_code?: string; /** 门店主编码 */
store_name?: string; /** 门店名称 */
field_set?: FieldSet;
change_type?: "FIELD" | "LICENSE_RENEWAL" | "LICENSE_REVOKE" | "STATUS" | "LOGIC_DELETE";
status?: ChangeRequestStatus;
applicant?: ApproverRef;
approver?: ApproverRef;
reason?: string; /** 整单变更原因 */
timeout_flags?: TimeoutFlags;
submitted_at?: string; /** 提交时间 */
}

export interface TimeoutFlags  /** 审批超时标记（只读） */
{
reminded_48h?: boolean; /** 48h 已提醒 */
escalated_72h?: boolean; /** 72h 已升级收权 */
}

export interface ChangeRequestDetail  /** 变更单全字段（10.3） */
{
id?: string; /** 单号 */
store_code?: string; /** 门店主编码 */
field_set?: FieldSet;
change_type?: "FIELD" | "LICENSE_RENEWAL" | "LICENSE_REVOKE" | "STATUS" | "LOGIC_DELETE";
items?: {
  field?: string; /** 字段名 */
  before?: unknown; /** 变更前值（服务端快照，🔒按角色脱敏） */
  after?: unknown; /** 变更后值 */
  reason?: string; /** 字段级原因 */
  }[]; /** FIELD 类字段级前后对比 */
payload?: {
  old_license_id?: string; /** LICENSE_RENEWAL：旧证 ID */
  new_license?: LicenseUpsert;
  license_id?: string; /** LICENSE_REVOKE：待作废证照 ID */
  to_status?: StoreStatus;
  effective_date?: string; /** STATUS：生效日期 */
  reason?: string; /** LOGIC_DELETE / LICENSE_REVOKE：原因 */
  }; /** 非 FIELD 类载荷，按 change_type 取子字段集 */
base_version?: number; /** 提交时门店版本快照 */
reason?: string; /** 整单变更原因 */
attachment_ids?: string[];
applicant?: ApproverRef;
approver?: ApproverRef;
approver_chain?: {
  user?: ApproverRef;
  action?: "RESOLVED" | "DELEGATED" | "ESCALATED" | "TRANSFERRED";
  at?: string;
  reason?: string;
  }[]; /** 解析/委托/升级/转交链 */
status?: ChangeRequestStatus;
source?: "MANUAL" | "API" | "MIGRATION"; /** 手工 / 接口 / 迁移 */
opinion?: string | null; /** 审批意见（通过时） */
reject_reason?: string | null; /** 驳回原因（驳回必填） */
timeout_flags?: TimeoutFlags;
submitted_at?: string; /** 提交时间 */
processed_at?: string | null; /** 处理时间（未处理为 null） */
}

export interface RowError  /** 逐行错误定位（11.2/11.3/17.4 errors 元素） */
{
row?: number; /** 行号 */
field?: string; /** 字段 */
reason?: string; /** 错误原因 */
}

export interface ImportBatchResult  /** 导入批次校验结果（11.2/11.3 出参） */
{
batch_id?: string; /** 批次 ID */
status?: "VALIDATING" | "VALIDATED" | "FAILED"; /** 校验中（大文件异步）/ 校验完成 / 校验失败 */
total_rows?: number; /** 总行数 */
success_rows?: number; /** 预校验通过行数 */
fail_rows?: number; /** 失败行数 */
errors?: RowError[]; /** 逐行错误定位 */
expires_at?: string; /** 校验结果失效时间（校验完成+24h；过期确认→40912） */
}

export interface ColumnConfigEntry  /** 列配置项（12.1/12.2） */
{
field?: string; /** 列字段名 */
visible?: boolean; /** 是否可见 */
order?: number; /** 排序号 */
}

export interface SearchResults  /** 全局搜索结果（12.4；每类 ≤8 条，元素字段为建议最小集 [评审确认]） */
{
stores?: {
  code?: string;
  name?: string;
  status?: StoreStatus;
  city_name?: string;
  }[];
licenses?: {
  id?: string;
  store_code?: string;
  store_name?: string;
  type_code?: string;
  license_no?: string;
  status?: LicenseStatusEnum;
  }[];
change_requests?: {
  id?: string;
  store_code?: string;
  store_name?: string;
  field_set?: FieldSet;
  status?: ChangeRequestStatus;
  }[];
}

export interface DashboardSummary  /** 工作台汇总（12.5） */
{
store_total?: number; /** 范围内门店总数 */
by_status?: {
  [key: string]: number;
  }; /** 状态分布（8 枚举键） */
expiring_licenses?: number; /** 临期证照数（90 天窗） */
compliance_abnormal?: number; /** 合规异常门店数 */
pending_approvals?: number; /** 我的待审批数 */
recent_activities?: {
  type?: string; /** 动态类型 */
  store_code?: string;
  store_name?: string;
  content?: string;
  occurred_at?: string;
  }[]; /** 最近动态（条数上限 [评审确认]） */
}

export interface QualityReport  /** 数据质量报表（12.6） */
{
field_completeness?: {
  field?: string;
  filled?: number;
  total?: number;
  rate?: number;
  }[]; /** 字段完整率 */
duplicate_count?: number; /** 疑似重复档案数（软阻断口径） */
abnormal_status_count?: number; /** 异常状态门店数 */
}

export interface Notification  /** 通知（13.1 list 元素） */
{
id?: string; /** 通知 ID */
type?: "APPROVAL_RESULT" | "EXPIRY_WARN" | "TIMEOUT_WARN" | "SYSTEM"; /** 审批结果 / 临期提醒 / 超时提醒 / 系统 */
title?: string; /** 标题 */
content?: string; /** 内容 */
link?: string; /** 跳转链接（单据/门店详情） */
read?: boolean; /** 是否已读 */
created_at?: string; /** 产生时间 */
}

export interface AuditLog  /** 操作日志（14.1 list 元素） */
{
id?: string; /** 日志 ID */
type?: "login" | "create" | "edit" | "delete" | "approve" | "withdraw" | "delegate" | "import" | "export" | "permission_change" | "api_call" | "permission_denied" | "account_freeze"; /** 操作类型 */
operator?: Operator;
time?: string; /** 操作时间 */
ip?: string; /** 来源 IP */
target?: string; /** 目标对象标识 */
detail?: Record<string, unknown>; /** 操作详情（条件/条数/是否含敏感字段等，按 type 结构不同） */
source_ref?: string; /** 来源单据号 */
}

export interface FieldSnapshot  /** 字段级变更快照（14.2 list 元素） */
{
id?: string; /** 快照 ID */
store_code?: string; /** 门店主编码 */
field?: string; /** 变更字段名 */
before?: unknown; /** 变更前值（🔒敏感字段按角色脱敏） */
after?: unknown; /** 变更后值（同上） */
operator?: Operator;
time?: string; /** 变更时间 */
ip?: string; /** 来源 IP */
source_ref?: string; /** 来源单据号（变更单/导入批次） */
}

export interface ApiApp  /** 接入应用（15.2/15.3 出参；不含 client_secret） */
{
id?: string; /** 应用 ID */
name?: string; /** 应用名称 */
client_id?: string; /** 凭证 ID（不含 secret） */
authorized_field_sets?: string[]; /** 授权字段集 */
data_scope?: OpenDataScope;
webhook_url?: string; /** 事件投递地址 */
rate_limit_qps?: number; /** 限流值 */
status?: "ENABLED" | "DISABLED";
created_at?: string; /** 创建时间 */
}

export interface ApiCallLog  /** open-api 调用日志（15.5 list 元素） */
{
time?: string; /** 调用时间 */
endpoint?: string; /** 接口路径 */
store_codes?: string[]; /** 本次查询涉及的门店（谁/何时/查了哪些门店） */
result?: "SUCCESS" | "DENIED" | "ERROR";
ip?: string; /** 调用方 IP */
}

export interface DeadLetter  /** 死信（15.6 list 元素） */
{
event_id?: string; /** 事件 ID */
store_code?: string; /** 门店主编码 */
store_version?: number; /** 事件版本 */
fail_reason?: string; /** 最后一次失败原因 */
retry_count?: number; /** 已重试次数（上限 5） */
last_attempt_at?: string; /** 最后尝试时间 */
}

export interface OpenStoreProfile  /** open-api Store 候选全集（15.7/15.8/15.10 及 15.9/15.12 data）；仅返回 authorized_field_sets 内字段，未授权字段不出现（字段过滤）；🔒字段须显式授权 */
{
code?: string; /** 主编码 */
name?: string; /** 门店名称 */
brand_code?: string; /** 品牌 */
business_mode?: BusinessMode;
region_org_id?: string; /** 归属大区节点 */
city_org_id?: string; /** 归属城市节点 */
management_company?: string; /** 管理公司 */
province?: string; /** 省 */
city?: string; /** 市 */
district?: string; /** 区县 */
address?: string; /** 详细地址 */
longitude?: number | null; /** 经度 */
latitude?: number | null; /** 纬度 */
business_area?: string | null; /** 商圈 */
building_area?: number | null; /** 建筑面积 */
room_count?: number; /** 客房数 */
meeting_room_count?: number | null; /** 会议室数 */
parking_count?: number | null; /** 停车位数 */
opening_date?: string | null; /** 开业日期 */
listing_date?: string | null; /** 挂牌日期 */
star_level?: string; /** 星级 */
customer_segment?: string | null; /** 客群定位 */
status?: StoreStatus;
manager_name?: string; /** 店长姓名 */
manager_phone?: string; /** 🔒店长电话（须显式授权） */
license_no?: string; /** 营业执照号 */
credit_code?: string; /** 统一社会信用代码 */
ext_mappings?: {
  system_code?: string;
  ext_code?: string;
  }[];
version?: number; /** 门店版本（单调递增，幂等键组成） */
updated_at?: string; /** 更新时间 */
}

export interface StoreChangePage  /** 增量查询结果（15.9 data） */
{
list?: {
  store_code?: string; /** 门店主编码 */
  version?: number; /** 变更后版本 */
  changed_fields?: string[]; /** 变更字段名列表 */
  changed_at?: string; /** 变更时间 */
  data?: OpenStoreProfile;
  }[];
next_cursor?: string | null; /** 下页游标；null 表示无更多 */
}

export interface EventEnvelope  /** 事件信封（15.12 events 元素 / 15.13 Webhook body）；幂等键 store_code + store_version，下游按序应用、旧版本丢弃、重复幂等 */
{
event_id?: string; /** 事件唯一 ID */
event_type?: EventTypeEnum;
store_code?: string; /** 门店主编码 */
store_version?: number; /** 门店版本（单调） */
changed_fields?: string[]; /** 变更字段 */
occurred_at?: string; /** 事件时间 */
data?: OpenStoreProfile;
baseline_version?: string | null; /** 仅 migration.baseline：全量快照基线版本 */
}

export interface ReconReportResult  /** 对账上报结果（16.1/16.2 出参） */
{
report_id?: string; /** 上报批次 ID（入暂存表） */
accepted_rows?: number; /** 接收行数 */
rejected?: {
  row?: number; /** 行号 */
  reason?: string; /** 拒收原因 */
  }[]; /** 拒收行 */
}

export interface ReconDiff  /** 对账差异（16.4 list 元素） */
{
diff_id?: string; /** 差异 ID */
store_code?: string; /** 门店主编码 */
field?: string; /** 差异字段（name/status/address/room_count/ext_mapping/count） */
our_value?: unknown; /** 本系统值 */
downstream_value?: unknown; /** 下游上报值 */
status?: "OPEN" | "CLOSED"; /** OPEN 未闭环 / CLOSED 已闭环 */
}

export interface ReconSummary  /** 对账报表（16.5 data） */
{
consistency_rate?: number; /** 一致率（仅覆盖已接入对账下游） */
diff_total?: number; /** 差异总数 */
closed?: number; /** 已闭环数 */
unclosed?: number; /** 未闭环数 */
closure_rate?: number; /** 闭环率 */
by_app?: {
  app_id?: string;
  name?: string;
  consistency_rate?: number;
  diff_total?: number;
  unclosed?: number;
  }[]; /** 分应用统计 */
not_integrated?: {
  app_id?: string;
  name?: string;
  }[]; /** 未接入下游登记「未接入」，不纳入一致性承诺 */
}

export interface Dispute  /** 差异反馈单（16.7 list 元素） */
{
id?: string; /** 差异单 ID */
diff_id?: string; /** 关联差异 ID */
statement?: string; /** 差异陈述 */
status?: DisputeStatus;
conclusion?: ("OURS_ERROR" | "DOWNSTREAM_ERROR") | null; /** 未核实为 null */
change_request_id?: string | null; /** 关联修正变更单（OURS_ERROR 时） */
submitted_by?: {
  user_id?: string | null;
  app_id?: string | null;
  name?: string;
  }; /** 提交方 {user_id 或 app_id, name} */
submitted_at?: string; /** 提交时间 */
resolved_by?: ({
  user_id?: string;
  name?: string;
  }) | null; /** 核实人 {user_id, name} */
resolved_at?: string | null; /** 闭环时间 */
history?: {
  action?: string; /** 处理动作 */
  operator?: string; /** 操作人 */
  at?: string;
  remark?: string;
  }[]; /** 处理留痕 */
}

export type DisputeDetail = Dispute & {
store_code?: string; /** 门店主编码（冗余展示字段 [评审确认]） */
} /** 差异单详情（16.8）＝16.7 全字段＋store_code */

export interface SignOff  /** 迁移批次签批记录（17.3/17.4/17.7；与批次绑定、可审计） */
{
user?: Operator;
signed_at?: string; /** 签署时间 */
}

export interface MigrationReconcileSummary  /** 批次对账摘要（17.3/17.4 reconcile_summary；未对账为 null） */
{
key_field_rate?: number; /** 关键字段一致率 */
code_unique_rate?: number; /** 编码唯一率 */
one_store_one_file_rate?: number; /** 一店一档率 */
diff_count?: number; /** 差异数 */
}

export interface MigrationBatch  /** 迁移批次（17.3 list 元素） */
{
id?: string; /** 批次 ID */
batch_no?: string; /** 批次号（MI-yyyy-序列） */
source_name?: string; /** 存量来源 */
total_rows?: number; /** 批次行数 */
status?: BatchStatusEnum;
sign_offs?: SignOff[]; /** 签批记录 */
suppress_events?: boolean; /** 恒 true（迁移期事件抑制） */
reconcile_summary?: MigrationReconcileSummary;
created_by?: Operator;
created_at?: string; /** 创建时间 */
}

export type MigrationBatchDetail = MigrationBatch & {
success_rows?: number; /** 预校验通过行数 */
fail_rows?: number; /** 失败行数 */
errors?: RowError[]; /** 逐行错误 */
adjudication_count?: number; /** 待裁决映射冲突数 */
rolled_back_mark?: string | null; /** 回滚后留痕标记「随批次回滚作废」（不物理删除；未回滚为 null） */
} /** 迁移批次详情（17.4）＝17.3 全字段＋预校验/裁决/回滚留痕 */

export interface AdjudicationItem  /** 迁移人工裁决项（17.5 list 元素） */
{
id?: string; /** 裁决项 ID */
type?: "ONE_CODE_MULTI_STORE" | "ONE_STORE_MULTI_CODE"; /** 一码对多店 / 一店对多码 */
old_codes?: {
  source_name?: string; /** 存量来源名 */
  old_code?: string; /** 旧编码 */
  }[]; /** 冲突旧编码 */
candidates?: {
  store_code?: string;
  name?: string;
  address?: string;
  }[]; /** 候选门店 */
status?: "PENDING" | "RESOLVED";
}

export interface MigrationReconcileResult  /** 迁移对账结果（17.9 双方法出参）；key_field_rate 仅由对账计算，无人工修改接口（修正原型 D-08） */
{
key_field_rate?: number; /** 关键字段一致率 */
hard_constraints?: {
  code_unique_rate?: number; /** 编码唯一性（硬约束，须 100%） */
  one_store_one_file_rate?: number; /** 一店一档（硬约束，须 100%） */
  }; /** 硬约束（须 100%，不适用容差） */
diffs?: {
  store_code?: string;
  field?: string;
  source_value?: unknown; /** 源数据值 */
  migrated_value?: unknown; /** 迁移后值 */
  }[]; /** 差异明细 */
parallel_gate?: "PASS" | "FAIL"; /** 进并行期判定：rate≥99.5% 且硬约束 100%→PASS，否则 FAIL */
switch_gate?: "PASS" | "FAIL"; /** 切换判定：rate=100% 且差异全闭环 且硬约束 100%→PASS，否则 FAIL */
}

export type ListAccountsQuery = {
keyword?: string; /** 账号/姓名模糊 */
status?: "ACTIVE" | "FROZEN";
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListAccountsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<AccountListItem>
}
export type AssignAccountRolesPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type AssignAccountRolesBody = {
role_ids: string[]; /** 角色 ID 全量覆盖 */
}
export interface AssignAccountRolesData {
id?: string;
role_ids?: string[];
}
export type SetAccountStatusPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type SetAccountStatusBody = {
status: "ACTIVE" | "FROZEN"; /** 目标状态 */
reason: string; /** 操作原因（留痕） */
}
export interface SetAccountStatusData {
id?: string;
status?: "ACTIVE" | "FROZEN";
}
export type ListApiAppsQuery = {
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListApiAppsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<ApiApp>
}
export type CreateApiAppBody = {
name: string; /** 应用名称（如 PMS） */
authorized_field_sets: string[]; /** 授权字段集（如 BASIC_PROFILE / STATUS / LICENSE_SUMMARY / CONTRACT_SUMMARY [清单评审冻结]） */
data_scope?: OpenDataScope;
webhook_url?: string; /** 事件投递地址（HTTPS） */
rate_limit_qps?: number; /** 应用限流，默认 50 [待确认] */
}
export interface CreateApiAppData {
id?: string; /** 应用 ID */
client_id?: string; /** 应用凭证 ID */
client_secret?: string; /** 仅创建时返回一次，此后不可查（重置走 15.4） */
}
export type UpdateApiAppPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type UpdateApiAppBody = {
authorized_field_sets?: string[]; /** 授权字段集 */
data_scope?: OpenDataScope;
webhook_url?: string; /** 投递地址 */
status?: "ENABLED" | "DISABLED";
rate_limit_qps?: number; /** 限流值 */
}
export type ListApiAppCallLogsPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ListApiAppCallLogsQuery = {
from?: string; /** 时间范围起 */
to?: string; /** 时间范围止 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListApiAppCallLogsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<ApiCallLog>
}
export type ListApiAppDeadLettersPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ListApiAppDeadLettersQuery = {
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListApiAppDeadLettersData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<DeadLetter>
}
export type ResetApiAppSecretPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export interface ResetApiAppSecretData {
client_secret?: string; /** 新 secret（仅此一次返回）；旧值即时失效 */
}
export type GetAttachmentDownloadUrlPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export interface GetAttachmentDownloadUrlData {
url?: string; /** OSS 私有桶短时效签名 URL（默认 5 分钟 [待确认]） */
expires_at?: string; /** URL 失效时间 */
}
export type ListFieldSnapshotsQuery = {
store_code?: string; /** 按门店筛选 */
field?: string; /** 按字段筛选 */
from?: string; /** 时间范围起 */
to?: string; /** 时间范围止 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListFieldSnapshotsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<FieldSnapshot>
}
export type ListAuditLogsQuery = {
type?: "login" | "create" | "edit" | "delete" | "approve" | "withdraw" | "delegate" | "import" | "export" | "permission_change" | "api_call" | "permission_denied" | "account_freeze";
keyword?: string; /** 操作人/目标模糊 */
from?: string; /** 时间范围起 */
to?: string; /** 时间范围止 */
target?: string; /** 目标对象（门店编码/附件 ID 等） */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListAuditLogsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<AuditLog>
}
export type FeishuAuthorizeQuery = {
redirect_url?: string; /** 登录成功后前端回跳地址（本站相对路径白名单，随 state 落库原样返回） */
}
export type FeishuCallbackBody = {
code: string; /** 飞书回调页 query 中的授权码，一次性 */
state: string; /** 飞书回调页 query 中的 state，服务端校验并原子消费 */
}
export interface FeishuCallbackData {
access_token?: string; /** 业务访问 token（前端新增 completeFeishuCallback 直接读取此字段，不改既有 res.token 路径） */
token_type?: string; /** 固定 Bearer */
expires_in?: number; /** token 有效秒数 */
user?: UserInfo;
is_new_account?: boolean; /** 是否首次登录自动建号 */
redirect_url?: string; /** 登录成功后前端回跳地址（相对路径） */
}
export type LoginBody = {
account: string; /** 本地受控账号 */
password: string; /** 密码；错误→40102；冻结账号→40103 */
}
export interface LoginData {
login_token?: string; /** 临时凭证，仅用于 MFA 第二步 */
mfa_required?: boolean; /** 恒 true（本地账号强制 MFA） */
user?: UserInfo;
expires_in?: number; /** login_token 有效秒数 */
}
export type LogoutData = Record<string, unknown>
export type VerifyMfaBody = {
login_token: string; /** 1.1 返回的临时凭证 */
mfa_code: string; /** 6 位数字动态码；错误→40104 */
}
export interface VerifyMfaData {
token?: string; /** 业务访问 token */
expires_in?: number; /** token 有效秒数 */
user?: UserInfo;
}
export interface GetPermissionsData {
routes?: {
  path?: string;
  name?: string;
  permission?: string;
  }[]; /** 可见路由 */
buttons?: string[]; /** 按钮级权限码 */
data_scope?: DataScope;
field_permissions?: {
  [key: string]: "FULL" | "MASKED" | "HIDDEN";
  }; /** 字段级授权，key 为字段名 */
roles?: string[]; /** 当前角色编码 */
}
export type SsoCallbackQuery = {
code: string; /** IdP 授权码 */
state: string; /** 防 CSRF 状态串 */
}
export interface SsoCallbackData {
token?: string; /** 业务访问 token */
expires_in?: number; /** 有效秒数 */
user?: UserInfo;
redirect_url?: string; /** 前端回跳地址 */
}
export type SsoLoginQuery = {
redirect_url?: string; /** 登录成功后前端回跳地址（白名单校验） */
}
export type ListChangeRequestsQuery = {
box: "todo" | "done" | "mine"; /** todo 待办 / done 已办 / mine 我发起 */
status?: ChangeRequestStatus;
store_code?: string; /** 按门店筛选 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListChangeRequestsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<ChangeRequestSummary>
}
export type SubmitChangeRequestBody = {
store_code: string; /** 门店主编码 */
field_set: FieldSet;
change_type?: "FIELD" | "LICENSE_RENEWAL" | "LICENSE_REVOKE" | "STATUS" | "LOGIC_DELETE"; /** 默认 FIELD；LICENSE_RENEWAL/LICENSE_REVOKE 走 7.3/7.4，STATUS 走 9.2，LOGIC_DELETE 走 4.6 */
items?: ChangeRequestItem[]; /** FIELD 类必填；字段级变更项 */
reason: string; /** 整单原因 */
attachment_ids?: string[]; /** 证明材料附件 */
}
export interface SubmitChangeRequestData {
id?: string; /** 变更单号 */
base_version?: number; /** 提交时门店版本快照（生效时比对，不一致→40905） */
approver?: ApproverRef;
}
export type GetChangeRequestDetailPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ApproveChangeRequestPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ApproveChangeRequestBody = {
opinion?: string; /** 审批意见 */
}
export interface ApproveChangeRequestData {
store_version?: number; /** 生效后门店版本 */
event_id?: string; /** outbox 事件 ID（下游可经 15.12 拉取） */
}
export type DelegateChangeRequestPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type DelegateChangeRequestBody = {
to_user_id: string; /** 新审批人；校验同权限，否则 40001 */
reason?: string; /** 委托原因 */
}
export interface DelegateChangeRequestData {
id?: string; /** 单号 */
approver?: ApproverRef;
}
export type RejectChangeRequestPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type RejectChangeRequestBody = {
reason: string; /** 驳回原因；缺失→40001 */
}
export interface RejectChangeRequestData {
id?: string; /** 单号 */
status?: "REJECTED";
}
export type WithdrawChangeRequestPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export interface WithdrawChangeRequestData {
id?: string; /** 单号 */
status?: "WITHDRAWN";
}
export type GetColumnConfigQuery = {
view: string; /** 视图标识，如 stores */
}
export interface GetColumnConfigData {
columns?: ColumnConfigEntry[];
}
export type SaveColumnConfigBody = {
view: string; /** 视图标识 */
columns: ColumnConfigEntry[]; /** field 须在视图列白名单内 */
}
export interface SaveColumnConfigData {
columns?: ColumnConfigEntry[];
}
export type ListContractsQuery = {
keyword?: string; /** 合同编号/签约主体模糊匹配 */
type?: ContractType;
status?: "ACTIVE" | "EXPIRING" | "EXPIRED" | "TERMINATED" | "RENEWED";
store_code?: string; /** 按门店筛选 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListContractsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<ContractRecord>
}
export type GetContractDetailPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type GetRentSchedulePath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type GetRentScheduleQuery = {
year?: number; /** 指定年度（如 2027）；缺省返回逐年列表 */
}
export interface GetRentScheduleData {
schedule?: {
  year?: number;
  amount?: number; /** 🔒该年金额；未授权角色 "***" */
  }[]; /** 逐年列表 */
requested_year?: number | null; /** 指定 year 时回显 */
amount?: number | null; /** 🔒指定 year 时该年金额；未授权角色 "***" */
}
export type ListExpiringContractsQuery = {
bucket?: "180" | "90" | "30"; /** 剩余天数区间；缺省返回全部临期 */
store_code?: string; /** 按门店筛选 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListExpiringContractsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<ContractRecord>
}
export type ListDictItemsPath = {
type: "brand" | "business_mode" | "city" | "business_area" | "star_level" | "license_type" | "contract_type" | "ext_system"; /** 字典类型 [待确认：字典冻结 D-03] */
}
export type ListDictItemsQuery = {
include_disabled?: boolean; /** 默认 false 仅启用项 */
}
export type CreateDictItemPath = {
type: "brand" | "business_mode" | "city" | "business_area" | "star_level" | "license_type" | "contract_type" | "ext_system"; /** 字典类型 [待确认：字典冻结 D-03] */
}
export type CreateDictItemBody = {
code: string; /** 编码；重复→40909 */
name: string; /** 名称 */
sort?: number; /** 排序号 */
extra?: Record<string, unknown>; /** 扩展属性（同 3.1），如 license_type 含 {is_core, conditional, region} */
}
export type UpdateDictItemPath = {
type: "brand" | "business_mode" | "city" | "business_area" | "star_level" | "license_type" | "contract_type" | "ext_system"; /** 字典类型 [待确认：字典冻结 D-03] */
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type UpdateDictItemBody = {
name?: string;
sort?: number;
status?: "ENABLED" | "DISABLED";
}
export type ListDisputesQuery = {
status?: DisputeStatus;
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListDisputesData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<Dispute>
}
export type CreateDisputeBody = {
diff_id: string; /** 关联差异 ID */
statement: string; /** 差异陈述（下游认为的正确值与依据） */
}
export interface CreateDisputeData {
dispute_id?: string; /** 差异单 ID */
status?: "PENDING";
}
export type GetDisputeDetailPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ResolveDisputePath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ResolveDisputeBody = {
conclusion: "OURS_ERROR" | "DOWNSTREAM_ERROR"; /** 本系统错误 / 下游错误 */
change_request_id?: string; /** OURS_ERROR 必填；关联修正变更单（走变更流程修正并发布事件，不直改） */
remark?: string; /** 核实说明 */
}
export interface ResolveDisputeData {
id?: string; /** 差异单 ID */
status?: "CORRECTING" | "NOTIFIED" | "CLOSED";
}
export type ExportStoresBody = {
filters?: {
  keyword?: string; /** 编码/名称/地址模糊 */
  code?: string; /** 主编码精确 */
  name?: string; /** 名称模糊 */
  brand?: string; /** 品牌 [字典] */
  business_mode?: BusinessMode;
  region_org_id?: string; /** 大区节点 */
  city_org_id?: string; /** 城市节点 */
  status?: StoreStatus;
  license_status?: LicenseStatusEnum;
  contract_expiry_from?: string; /** 合同到期区间起 */
  contract_expiry_to?: string; /** 合同到期区间止 */
  compliance_tag?: string; /** 合规异常标记（同 4.1） */
  }; /** 与 4.1 门店检索条件一致 */
columns?: string[]; /** 导出列；缺省按用户列配置（12.1） */
}
export type ListExtAccountsQuery = {
store_code?: string; /** 按门店过滤 */
status?: "ACTIVE" | "FROZEN" | "EXPIRED";
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListExtAccountsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<ExtAccountListItem>
}
export type CreateExtAccountBody = {
store_code: string; /** 绑定门店（仅本店） */
name: string; /** 姓名 */
mobile: string; /** 手机号，11 位 */
expire_at: string; /** 有效期截止（到期自动冻结，AC-31） */
allowed_fields: string[]; /** 最小字段集白名单 */
}
export interface CreateExtAccountData {
id?: string;
account?: string;
}
export type UpdateExtAccountPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type UpdateExtAccountBody = {
expire_at?: string; /** 有效期截止（续期） */
status?: "ACTIVE" | "FROZEN";
allowed_fields?: string[];
}
export type ExtLoginBody = {
account: string; /** 外部加盟店账号 */
sms_code: string; /** 短信验证码；错误→40102；账号到期→40103 并记审计 */
}
export interface ExtLoginData {
token?: string; /** 外部域 token（与内部域隔离） */
expires_in?: number; /** 有效秒数 */
store_code?: string; /** 绑定门店主编码（仅本店） */
account_expire_at?: string; /** 账号有效期截止 */
}
export type SendSmsCodeBody = {
account: string; /** 外部账号；不存在/冻结不提示差异（防枚举） */
}
export interface SendSmsCodeData {
expires_in?: number; /** 验证码有效秒数（建议 300 [待确认]） */
}
export type DeleteExtMappingPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type DeleteExtMappingQuery = {
reason: string; /** 删除原因（留痕） */
}
export type DeleteExtMappingData = Record<string, unknown>
export type UpdateExtMappingPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type UpdateExtMappingBody = {
ext_code: string; /** 外部编码 */
reason: string; /** 修改原因（留痕） */
}
export interface TriggerHrSyncData {
sync_id?: string;
status?: "RUNNING" | "DONE" | "FAILED";
}
export type ListHrSyncConflictsQuery = {
status?: "OPEN" | "RESOLVED";
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListHrSyncConflictsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<HrSyncConflictItem>
}
export type GetImportBatchPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ConfirmImportBatchPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ConfirmImportBatchBody = {
skip_failed?: boolean; /** 默认 false；存在失败行且未跳过→40911 整批不入库；true 时跳过行留痕 */
}
export interface ConfirmImportBatchData {
batch_no?: string; /** 入库批次号 */
imported_rows?: number; /** 实际入库行数 */
skipped_rows?: number; /** 跳过行数（skip_failed=true 时） */
}
export type DownloadImportErrorReportPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ListExpiringLicensesQuery = {
days?: number; /** 临期窗口，默认 90 */
store_code?: string; /** 按门店筛选 */
type_code?: string; /** 按证照类型筛选 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListExpiringLicensesData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<LicenseRecord & {
  store_name?: string; /** 门店名称（列表展示用） */
  }>
}
export type ListMigrationAdjudicationsQuery = {
batch_id?: string; /** 按批次筛选 */
status?: "PENDING" | "RESOLVED";
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListMigrationAdjudicationsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<AdjudicationItem>
}
export type SubmitAdjudicationPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type SubmitAdjudicationBody = {
resolution: "MERGE" | "CREATE_NEW" | "DISCARD"; /** 归并到既有门店 / 确认为新门店 / 剔除该行 [枚举评审确认] */
target_store_code?: string; /** MERGE 必填（归并目标主编码） */
remark?: string; /** 裁决说明 */
}
export interface SubmitAdjudicationData {
id?: string; /** 裁决项 ID */
status?: "RESOLVED";
}
export type ListMigrationBatchesQuery = {
status?: BatchStatusEnum;
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListMigrationBatchesData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<MigrationBatch>
}
export interface CreateMigrationBatchData {
batch_id?: string; /** 批次 ID */
batch_no?: string; /** 批次号（MI-yyyy-序列） */
status?: "VALIDATING";
}
export type GetMigrationBatchDetailPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type ConfirmMigrationBatchPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export interface ConfirmMigrationBatchData {
batch_no?: string; /** 批次号 */
imported_rows?: number; /** 生效行数 */
}
export type RollbackMigrationBatchPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type RollbackMigrationBatchBody = {
reason: string; /** 回滚原因 */
confirm_batch_no: string; /** 手输完整批次号；不符→40914 */
}
export interface RollbackMigrationBatchData {
batch_no?: string; /** 批次号 */
status?: "ROLLED_BACK";
rollback_event_id?: string | null; /** migration.rollback 事件 ID（快照未发布时为 null） */
}
export type SignOffMigrationBatchPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type SignOffMigrationBatchBody = {
signers: string[]; /** 两位签批人 user_id（长度=2，角色校验） */
}
export interface SignOffMigrationBatchData {
id?: string; /** 批次 ID */
status?: "SIGNED";
sign_offs?: SignOff[];
}
export type SwitchMigrationBatchPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export interface SwitchMigrationBatchData {
batch_no?: string; /** 批次号 */
status?: "SWITCHED";
baseline_version?: string; /** 基线版本号 */
event_id?: string; /** migration.baseline 事件 ID */
}
export type GetMigrationReconcileResultQuery = {
batch_id: string; /** 批次 ID */
}
export type ReconcileMigrationBody = {
batch_id: string; /** 批次 ID */
}
export type ListNotificationsQuery = {
read?: boolean; /** 已读/未读筛选 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListNotificationsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<Notification>
unread_count?: number;
}
export type MarkNotificationReadPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export interface MarkNotificationReadData {
unread_count?: number; /** 标记后未读总数 */
}
export type ListOrgsQuery = {
tree?: boolean; /** 默认 true，返回三级树 */
}
export type CreateOrgBody = {
parent_id: string; /** 父节点（创建大区时为根） */
name: string; /** 名称 */
level: "REGION" | "CITY" | "STORE"; /** REGION / CITY / STORE；最多三级、不成环，违反→40001 */
}
export interface CreateOrgData {
id?: string;
org_path?: string;
}
export type DeleteOrgPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type DeleteOrgData = Record<string, unknown>
export type UpdateOrgPath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type UpdateOrgBody = {
name: string; /** 名称 */
}
export interface UpdateOrgData {
id?: string;
name?: string;
}
export type TransferStoreBody = {
store_code: string; /** 门店主编码 */
to_org_id: string; /** 目标城市节点 */
reason: string; /** 划转原因（留痕） */
}
export interface TransferStoreData {
store_code?: string; /** 门店主编码（不变） */
org_path?: string; /** 级联更新后的组织路径 */
version?: number; /** 门店版本 +1 */
}
export type ListReconDiffsQuery = {
job_id?: string; /** 按对账任务筛选 */
app_id?: string; /** 按下游应用筛选 */
status?: "OPEN" | "CLOSED"; /** OPEN 未闭环 / CLOSED 已闭环 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListReconDiffsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<ReconDiff>
}
export type TriggerReconJobBody = {
mode: ReconMode;
report_id?: string; /** 指定上报批次；缺省取最新 */
}
export interface TriggerReconJobData {
job_id?: string; /** 对账任务 ID */
}
export type GetReconSummaryQuery = {
from?: string; /** 统计区间起 */
to?: string; /** 统计区间止 */
}
export type ListRolesQuery = {
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListRolesData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<RoleListItem>
}
export type CreateRoleBody = {
name: string; /** 角色名称（唯一） */
data_scope_type: "ALL" | "REGION" | "CITY" | "STORE";
org_ids?: string[]; /** 授权组织节点（REGION/CITY 时必填） */
function_permissions: string[]; /** 功能权限码（查看/编辑/审批/导出/字典/删除等） */
field_permissions?: {
  [key: string]: "FULL" | "MASKED" | "HIDDEN";
  }; /** 字段级授权，key 为字段名；缺省按角色模板 */
}
export type UpdateRolePath = {
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type UpdateRoleBody = {
name?: string; /** 角色名称（唯一） */
data_scope_type?: "ALL" | "REGION" | "CITY" | "STORE";
org_ids?: string[];
function_permissions?: string[];
field_permissions?: {
  [key: string]: "FULL" | "MASKED" | "HIDDEN";
  };
}
export type GlobalSearchQuery = {
keyword: string; /** 跨实体关键词（门店编码/名称、证照编号、变更单号） */
}
export type ListStoresQuery = {
keyword?: string; /** 编码/名称/地址模糊 */
code?: string; /** 主编码精确 */
name?: string; /** 名称模糊 */
brand?: string; /** 品牌 [字典] */
business_mode?: BusinessMode;
region_org_id?: string; /** 大区节点 */
city_org_id?: string; /** 城市节点 */
status?: StoreStatus;
license_status?: LicenseStatusEnum; /** 存在该状态证照的门店 */
contract_expiry_from?: string; /** 合同到期区间起 */
contract_expiry_to?: string; /** 合同到期区间止 */
compliance_tag?: "LICENSE_EXPIRED" | "LICENSE_MISSING" | "LICENSE_RENEWING" | "CONTRACT_EXPIRED_NO_RENEWAL";
sort?: string; /** sort=`field,asc|desc`，白名单校验，非法→40001 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListStoresData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<StoreListItem>
data_scope?: DataScope & {
  description?: string; /** 范围告知文案 */
  };
}
export type CreateStoreBody = {
name: string; /** ★门店名称 */
brand_code: string; /** ★品牌 [字典] */
business_mode: BusinessMode;
region_org_id: string; /** ★大区节点 */
city_org_id: string; /** ★城市节点 */
management_company: string; /** ★管理公司 */
province: string; /** 省 [字典] */
city: string; /** 市 [字典] */
district: string; /** 区县 [字典] */
address: string; /** ★详细地址 */
longitude?: number; /** 经度（地图选点 P1） */
latitude?: number; /** 纬度 */
business_area?: string; /** 商圈 [字典] */
building_area?: number; /** 建筑面积 ㎡，≥0 */
room_count: number; /** ★客房数，>0 */
meeting_room_count?: number; /** 会议室数，≥0 */
parking_count?: number; /** 停车位，≥0 */
opening_date?: string; /** 开业日期 */
star_level: string; /** 星级/档次 [字典] */
customer_segment?: string; /** 客群定位 */
listing_date?: string; /** 挂牌日期 */
manager_name: string; /** 店长姓名 */
manager_phone: string; /** 🔒店长电话，11 位数字 */
owner_name: string; /** ★业主名称 */
owner_phone?: string; /** ★🔒业主联系方式 */
owner_id_no?: string; /** 🔒业主证件号（加密存储） */
bank_account?: string; /** 🔒银行账号（加密存储）[待确认字段字典] */
license_no: string; /** 营业执照号 */
credit_code: string; /** 统一社会信用代码，18 位格式校验 */
draft?: boolean; /** true=草稿：不生成主编码、不执行完整必填（契约决定，产品确认） */
dup_confirmed?: boolean; /** 查重命中时必填 true（勾选「已核实非重复」），否则 40917 */
confirm_remark?: string; /** dup_confirmed=true 时必填，核实说明写入审计 */
}
export interface CreateStoreData {
code?: string | null; /** 主编码（建议 MD+8 位序列 [待确认 10.1 #2]；draft=true 时为 null） */
version?: number; /** 固定 1 */
status?: StoreStatus;
}
export type GetStoreDetailPath = {
code: string; /** 门店主编码 */
}
export type UpdateStorePath = {
code: string; /** 门店主编码 */
}
export type UpdateStoreBody = {
business_area?: string; /** 商圈 [字典] */
building_area?: number; /** 建筑面积 */
meeting_room_count?: number; /** 会议室数 */
parking_count?: number; /** 停车位 */
longitude?: number; /** 经度 */
latitude?: number; /** 纬度 */
star_level?: string; /** 星级 [字典] */
customer_segment?: string; /** 客群定位 */
manager_name?: string; /** 店长姓名 */
manager_phone?: string; /** 🔒店长电话，11 位 */
license_no?: string; /** 营业执照号 */
credit_code?: string; /** 信用代码，18 位 */
opening_date?: string; /** 开业日期 */
listing_date?: string; /** 挂牌日期 */
}
export interface UpdateStoreData {
version?: number; /** 门店版本（+1） */
}
export type ListStoreContractsPath = {
code: string; /** 门店主编码 */
}
export type ListStoreContractsQuery = {
status?: "ACTIVE" | "EXPIRING" | "EXPIRED" | "TERMINATED" | "RENEWED";
}
export interface ListStoreContractsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<ContractRecord>
}
export type CreateContractPath = {
code: string; /** 门店主编码 */
}
export type CreateContractBody = {
contract_no: string; /** 合同编号，全局唯一；重复→40909 */
type: ContractType;
party_a: string; /** 签约主体 */
party_b: string; /** 对方主体 */
start_date: string; /** 合同起 */
end_date: string; /** 合同止；倒置→40001 */
amount_type: "RENT" | "FRANCHISE_FEE"; /** 金额类型 */
rent_amount: number; /** 🔒首期金额（>0）；财务/法务/管理员明文 */
escalation?: EscalationClause;
overlap_remark?: string; /** 与同店既有合同区间重叠时必填；缺失→40908（AC-32）；填写后可保存并留痕 */
attachment_ids?: string[]; /** 无附件允许保存，attachment_missing=true */
}
export type ListStoreExtMappingsPath = {
code: string; /** 门店主编码 */
}
export type CreateStoreExtMappingPath = {
code: string; /** 门店主编码 */
}
export type CreateStoreExtMappingBody = {
system_code: string; /** 外部系统 [字典 ext_system：PMS/CRS/FIN/FRANCHISE 等]；未配置→40001 */
ext_code: string; /** 外部编码（同系统内全局唯一）；被占用→40902 */
}
export type ListStoreLicensesPath = {
code: string; /** 门店主编码 */
}
export type ListStoreLicensesQuery = {
status?: LicenseStatusEnum;
include_history?: boolean; /** 默认 false（仅活跃+近期历史）；true 返回全部历史记录 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListStoreLicensesData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<LicenseRecord>
}
export type CreateLicensePath = {
code: string; /** 门店主编码 */
}
export type CreateLicenseBody = {
type_code: string; /** 证照类型 [字典 license_type]；未配置→40001 */
license_no: string; /** 证照编号 */
issuing_authority: string; /** 发证机关 */
issue_date: string; /** 发证日期 */
validity_mode: ValidityMode;
valid_from?: string; /** 有效期起；FIXED 必填 */
valid_to?: string | null; /** 有效期止；FIXED 必填且≥起（倒置→40001）；PERMANENT 必须置空 */
next_inspection_date?: string | null; /** 下次年检日期；ANNUAL 必填 */
attachment_ids?: string[]; /** 附件 ID（先经 6.1 上传） */
}
export type UpdateLicensePath = {
code: string; /** 门店主编码 */
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type UpdateLicenseBody = {
license_no?: string; /** 编号更正 */
issuing_authority?: string; /** 发证机关更正 */
issue_date?: string; /** 发证日期更正 */
attachment_ids?: string[]; /** 附件替换 */
}
export type InitiateLicenseRevokePath = {
code: string; /** 门店主编码 */
id: string; /** 资源 ID（语义随接口：账号/角色/附件/变更单/映射/批次/差异单等） */
}
export type InitiateLicenseRevokeBody = {
reason: string; /** 作废原因 */
attachment_ids?: string[]; /** 证明材料 */
}
export interface InitiateLicenseRevokeData {
change_request_id?: string; /** LICENSE_REVOKE 变更单号；审批通过后证照置 REVOKED */
}
export type InitiateLicenseRenewalPath = {
code: string; /** 门店主编码 */
}
export type InitiateLicenseRenewalBody = {
old_license_id: string; /** 待作废的旧证 ID（须为该店活跃记录） */
new_license: LicenseUpsert;
reason: string; /** 换证原因 */
attachment_ids?: string[]; /** 变更单证明材料 */
}
export interface InitiateLicenseRenewalData {
change_request_id?: string; /** 换证变更单号（后续走 10.4 approve / 10.5 reject） */
}
export type ListLifecycleEventsPath = {
code: string; /** 门店主编码 */
}
export type ListLifecycleEventsQuery = {
from?: string; /** 时间范围起 */
to?: string; /** 时间范围止 */
type?: string; /** 事件类型（STATUS_CHANGE / REMARK 等） */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface ListLifecycleEventsData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<LifecycleEvent>
}
export type CreateLifecycleEventPath = {
code: string; /** 门店主编码 */
}
export type CreateLifecycleEventBody = {
type: "REMARK"; /** 固定 REMARK（状态变更只能走 9.2） */
content: string; /** 备注内容 */
}
export type InitiateStoreLogicDeletePath = {
code: string; /** 门店主编码 */
}
export type InitiateStoreLogicDeleteBody = {
reason: string; /** 删除原因 */
}
export interface InitiateStoreLogicDeleteData {
change_request_id?: string; /** LOGIC_DELETE 变更单号；审批通过后列表不可见，审计/历史保留，无物理删除 */
}
export type GetStoreStatusOptionsPath = {
code: string; /** 门店主编码 */
}
export interface GetStoreStatusOptionsData {
current_status?: StoreStatus;
targets?: StatusOption[]; /** 合法下一状态列表 */
}
export type CreateStoreStatusTransitionPath = {
code: string; /** 门店主编码 */
}
export type CreateStoreStatusTransitionBody = {
to_status: StoreStatus;
reason: string; /** 变更原因；缺失→40001 */
effective_date: string; /** 生效日期 */
}
export interface CreateStoreStatusTransitionData {
version?: number; /** 流转后门店版本（+1） */
event_id?: string; /** 生命周期事件 ID */
}
export type GetStoreTagsPath = {
code: string; /** 门店主编码 */
}
export interface GetStoreTagsData {
tags?: {
  code?: "LICENSE_EXPIRED" | "LICENSE_MISSING" | "LICENSE_RENEWING" | "CONTRACT_EXPIRED_NO_RENEWAL"; /** 合规异常标记编码 */
  label?: string; /** 中文标签 */
  since?: string; /** 标记产生时间 */
  }[];
}
export type GetStoreTimelinePath = {
code: string; /** 门店主编码 */
}
export type GetStoreTimelineQuery = {
type?: string; /** 事件类型（STATUS_CHANGE / REMARK / FIELD_CHANGE 等） */
from?: string; /** 时间范围起 */
to?: string; /** 时间范围止 */
page?: number; /** 页码，从 1 起 */
size?: number; /** 每页条数，1~200 默认 20；超范围页返回空 list＋正确 total */
}
export interface GetStoreTimelineData {
  /** 总条数 */ total: number
  /** 当前页码（1 起） */ page: number
  /** 每页条数 */ size: number
  list: Array<LifecycleEvent>
}
export type CheckStoreDuplicateBody = {
address: string; /** 详细地址 */
brand_code: string; /** 品牌 [字典] */
room_count: number; /** 客房数 */
name?: string; /** 名称（辅助相似判断） */
}
export interface CheckStoreDuplicateData {
hit?: boolean; /** 是否命中相似 */
similar_stores?: SimilarStore[]; /** 命中时提示「检测到 N 条相似门店，请核实是否重复建档」 */
}
export type CreateDisputeViaOpenApiBody = {
diff_id: string; /** 关联差异 ID */
statement: string; /** 差异陈述（下游认为的正确值与依据） */
}
export interface CreateDisputeViaOpenApiData {
dispute_id?: string; /** 差异单 ID */
status?: "PENDING";
}
export type OpenPullEventsQuery = {
store_id?: string; /** 按门店筛选（主编码） */
from_version?: number; /** 版本区间起 */
to_version?: number; /** 版本区间止 */
from?: string; /** 时间窗起（事件保留 ≥30 天） */
to?: string; /** 时间窗止 */
}
export interface OpenPullEventsData {
events?: EventEnvelope[];
}
export type SubmitReconReportBody = {
report_date: string; /** 快照业务日 */
mode: ReconMode;
items: {
  store_code: string; /** 门店主编码 */
  name: string; /** 下游侧门店名称 */
  status: StoreStatus;
  address: string; /** 下游侧地址 */
  room_count: number; /** 下游侧房量 */
  ext_mappings?: {
    system_code?: string;
    ext_code?: string;
    }[];
  }[]; /** 门店快照列表 */
}
export type OpenListSnapshotsQuery = {
brand?: string; /** 品牌筛选 */
city?: string; /** 城市筛选 */
status?: StoreStatus;
cursor?: string; /** 游标 */
limit?: number; /** 单页条数（上限 [评审确认]） */
}
export interface OpenListSnapshotsData {
list?: OpenStoreProfile[];
next_cursor?: string | null; /** 下页游标 */
snapshot_version?: string; /** 快照基线版本号（全量对账基准） */
}
export type OpenFindStoreByExtCodeQuery = {
ext_system: string; /** 外部系统编码 [字典 ext_system]（如 PMS） */
ext_code: string; /** 外部编码 */
}
export interface OpenFindStoreByExtCodeData {
list?: OpenStoreProfile[]; /** 映射命中 0 或 1 条 */
}
export type OpenGetStoreByCodePath = {
code: string; /** 门店主编码 */
}
export type OpenGetStoreSummaryPath = {
code: string; /** 门店主编码 */
}
export interface OpenGetStoreSummaryData {
license_summary?: LicenseSummary;
contract_summary?: ContractSummary;
}
export type OpenListStoreChangesQuery = {
from: string; /** 增量窗起 */
to: string; /** 增量窗止；跨度 >7 天→40001 */
cursor?: string; /** 游标（上页 next_cursor） */
}
export type DeliverWebhookEventBody = EventEnvelope
