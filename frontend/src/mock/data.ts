/**
 * Mock 演示数据集（联调前基线；数字非量级输入，见原型说明 §6）。
 * 字段与契约 schema 同名对齐；敏感字段按脱敏口径输出 "***"（WBS FE 全局约束 2）。
 */

export type StoreStatus = 'PREPARING' | 'PENDING_OPEN' | 'OPEN' | 'RENOVATING' | 'SUSPENDED' | 'CLOSING' | 'CLOSED' | 'TERMINATED'
export type BusinessMode = 'DIRECT' | 'FRANCHISE' | 'MANAGED'
export type ComplianceTag = 'LICENSE_EXPIRED' | 'LICENSE_MISSING' | 'LICENSE_RENEWING' | 'CONTRACT_EXPIRED_NO_RENEWAL'

export interface DemoStore {
  code: string
  name: string
  brand_code: string
  business_mode: BusinessMode
  region_org_id: string
  city_org_id: string
  city_name: string
  status: StoreStatus
  room_count: number
  address: string
  manager_name: string
  manager_phone: string
  compliance_tags: ComplianceTag[]
  version: number
  updated_at: string
  org_path: string
  management_company: string
  province: string
  city: string
  district: string
  star_level: string
  opening_date: string | null
  former_names: string[]
}

export interface DemoOrg {
  id: string
  name: string
  type: 'HQ' | 'REGION' | 'CITY' | 'STORE'
  parent_id: string | null
  org_path: string
  children?: DemoOrg[]
}

export const DEMO_ORGS: DemoOrg[] = [
  {
    id: 'org-hq',
    name: '集团总部',
    type: 'HQ',
    parent_id: null,
    org_path: '/集团总部',
    children: [
      {
        id: 'org-r01',
        name: '华东大区',
        type: 'REGION',
        parent_id: 'org-hq',
        org_path: '/集团总部/华东大区',
        children: [
          { id: 'org-c01', name: '上海城市公司', type: 'CITY', parent_id: 'org-r01', org_path: '/集团总部/华东大区/上海城市公司', children: [] },
          { id: 'org-c02', name: '杭州城市公司', type: 'CITY', parent_id: 'org-r01', org_path: '/集团总部/华东大区/杭州城市公司', children: [] },
        ],
      },
      {
        id: 'org-r02',
        name: '华北大区',
        type: 'REGION',
        parent_id: 'org-hq',
        org_path: '/集团总部/华北大区',
        children: [{ id: 'org-c03', name: '北京城市公司', type: 'CITY', parent_id: 'org-r02', org_path: '/集团总部/华北大区/北京城市公司', children: [] }],
      },
    ],
  },
]

const STATUS_CYCLE: StoreStatus[] = ['OPEN', 'OPEN', 'OPEN', 'PENDING_OPEN', 'PREPARING', 'RENOVATING', 'SUSPENDED', 'CLOSED']
const MODE_CYCLE: BusinessMode[] = ['DIRECT', 'FRANCHISE', 'DIRECT', 'MANAGED', 'FRANCHISE']
const MANAGERS = ['陈建国', '刘晓梅', '王志强', '张丽', '赵国庆', '孙晓燕']
const CITIES_FULL: [string, string, string][] = [
  ['上海', '上海市', '浦东新区'],
  ['上海', '上海市', '徐汇区'],
  ['杭州', '杭州市', '西湖区'],
  ['杭州', '杭州市', '滨江区'],
  ['北京', '北京市', '朝阳区'],
]

function buildStores(): DemoStore[] {
  const out: DemoStore[] = []
  for (let i = 1; i <= 36; i++) {
    const [cityName, province, district] = CITIES_FULL[i % CITIES_FULL.length]!
    const cityOrg = cityName === '上海' ? 'org-c01' : cityName === '杭州' ? 'org-c02' : 'org-c03'
    const status = i === 7 ? 'CLOSED' : STATUS_CYCLE[i % STATUS_CYCLE.length]!
    const tags: ComplianceTag[] = []
    if (i % 9 === 0) tags.push('LICENSE_EXPIRED')
    if (i % 12 === 0) tags.push('LICENSE_MISSING')
    if (i % 11 === 0) tags.push('CONTRACT_EXPIRED_NO_RENEWAL')
    if (i % 15 === 0) tags.push('LICENSE_RENEWING')
    out.push({
      code: `S${1000 + i}`,
      name: `${cityName}${100 + i}号店`,
      brand_code: ['JJ', 'XJ', 'JJH', 'MD', 'GS'][i % 5]!,
      business_mode: MODE_CYCLE[i % MODE_CYCLE.length]!,
      region_org_id: cityOrg === 'org-c03' ? 'org-r02' : 'org-r01',
      city_org_id: cityOrg,
      city_name: cityName,
      status,
      room_count: 60 + ((i * 13) % 180),
      address: `${province}${district}示例路${i}号`,
      manager_name: MANAGERS[i % MANAGERS.length]!,
      manager_phone: '138' + String(10000000 + i * 137),
      compliance_tags: tags,
      version: 1 + (i % 4),
      updated_at: new Date(Date.now() - i * 3600_000).toISOString(),
      org_path: `/集团总部/${cityOrg === 'org-c03' ? '华北大区' : '华东大区'}/${cityName}城市公司`,
      management_company: `${cityName}XX酒店管理有限公司`,
      province,
      city: province,
      district,
      star_level: ['ONE_STAR', 'TWO_STAR', 'THREE_STAR', 'FOUR_STAR'][i % 4]!,
      opening_date: status === 'PREPARING' || status === 'PENDING_OPEN' ? null : `20${10 + (i % 12)}-0${1 + (i % 8)}-15`,
      former_names: i % 6 === 0 ? [`${cityName}${100 + i}号酒店（旧）`] : [],
    })
  }
  return out
}

export const DEMO_STORES: DemoStore[] = buildStores()

export interface DemoDictItem {
  id: string
  type: string
  code: string
  /** 契约 DictItem.name */
  name: string
  /** 契约 DictItem.sort */
  sort: number
  status: 'ENABLED' | 'DISABLED'
  /** 扩展属性：license_type 含 {is_core, conditional, region} */
  extra?: Record<string, unknown>
}

/** MVP 冻结字典（M0 拍板 5：品牌/经营模式/城市/星级/证照类型），其余增量维护 */
export const DEMO_DICTS: Record<string, DemoDictItem[]> = {
  brand: [
    { id: 'd1', type: 'brand', code: 'JJ', name: '锦江都城', sort: 1, status: 'ENABLED' },
    { id: 'd2', type: 'brand', code: 'XJ', name: '锦江之星', sort: 2, status: 'ENABLED' },
    { id: 'd3', type: 'brand', code: 'JJH', name: '锦江酒店', sort: 3, status: 'ENABLED' },
    { id: 'd4', type: 'brand', code: 'MD', name: '麗枫', sort: 4, status: 'ENABLED' },
    { id: 'd5', type: 'brand', code: 'GS', name: '维也纳', sort: 5, status: 'ENABLED' },
  ],
  business_mode: [
    { id: 'd10', type: 'business_mode', code: 'DIRECT', name: '直营', sort: 1, status: 'ENABLED' },
    { id: 'd11', type: 'business_mode', code: 'FRANCHISE', name: '加盟', sort: 2, status: 'ENABLED' },
    { id: 'd12', type: 'business_mode', code: 'MANAGED', name: '管理输出', sort: 3, status: 'ENABLED' },
  ],
  city: [
    { id: 'd20', type: 'city', code: 'C-SH', name: '上海', sort: 1, status: 'ENABLED' },
    { id: 'd21', type: 'city', code: 'C-HZ', name: '杭州', sort: 2, status: 'ENABLED' },
    { id: 'd22', type: 'city', code: 'C-BJ', name: '北京', sort: 3, status: 'ENABLED' },
  ],
  star_level: [
    { id: 'd30', type: 'star_level', code: 'ONE_STAR', name: '一星', sort: 1, status: 'ENABLED' },
    { id: 'd31', type: 'star_level', code: 'TWO_STAR', name: '二星', sort: 2, status: 'ENABLED' },
    { id: 'd32', type: 'star_level', code: 'THREE_STAR', name: '三星', sort: 3, status: 'ENABLED' },
    { id: 'd33', type: 'star_level', code: 'FOUR_STAR', name: '四星', sort: 4, status: 'ENABLED' },
  ],
  license_type: [
    { id: 'd40', type: 'license_type', code: 'BIZ_LICENSE', name: '营业执照', sort: 1, status: 'ENABLED', extra: { is_core: true } },
    { id: 'd41', type: 'license_type', code: 'FIRE_ACCEPT', name: '消防验收/备案', sort: 2, status: 'ENABLED', extra: { is_core: true } },
    { id: 'd42', type: 'license_type', code: 'SPECIAL_INDUSTRY', name: '特种行业许可', sort: 3, status: 'ENABLED', extra: { is_core: true } },
    { id: 'd43', type: 'license_type', code: 'HYGIENE_PERMIT', name: '卫生许可', sort: 4, status: 'ENABLED', extra: { is_core: true } },
    { id: 'd44', type: 'license_type', code: 'FOOD_PERMIT', name: '食品经营许可', sort: 5, status: 'ENABLED', extra: { is_core: false, conditional: '含餐饮业务' } },
    { id: 'd45', type: 'license_type', code: 'ELEVATOR_CHECK', name: '电梯年检', sort: 6, status: 'ENABLED', extra: { is_core: false, conditional: '含电梯' } },
  ],
}

export interface DemoNotification {
  id: string
  type: 'APPROVAL_RESULT' | 'EXPIRY_WARN' | 'TIMEOUT_WARN' | 'SYSTEM'
  title: string
  content: string
  link: string
  read: boolean
  created_at: string
}

export const DEMO_NOTIFICATIONS: DemoNotification[] = [
  { id: 'n1', type: 'APPROVAL_RESULT', title: '变更单 CR-2026-0012 已生效', content: '门店 S1003 名称变更审批通过并生效', link: '/approvals?cr=CR-2026-0012', read: false, created_at: new Date(Date.now() - 3600_000).toISOString() },
  { id: 'n2', type: 'EXPIRY_WARN', title: '证照临期提醒', content: 'S1009 营业执照将于 45 天后到期', link: '/licenses?store=S1009', read: false, created_at: new Date(Date.now() - 8 * 3600_000).toISOString() },
  { id: 'n3', type: 'TIMEOUT_WARN', title: '审批超时升级', content: 'CR-2026-0008 审批超 72h，已升级至区域负责人', link: '/approvals?cr=CR-2026-0008', read: false, created_at: new Date(Date.now() - 26 * 3600_000).toISOString() },
  { id: 'n4', type: 'APPROVAL_RESULT', title: '变更单 CR-2026-0005 已驳回', content: '合同信息变更被驳回：附件缺失', link: '/approvals?cr=CR-2026-0005', read: true, created_at: new Date(Date.now() - 3 * 86400_000).toISOString() },
  { id: 'n5', type: 'SYSTEM', title: '对账任务完成', content: '本周与 PMS 全量对账完成，一致率 99.4%', link: '/integrations', read: true, created_at: new Date(Date.now() - 5 * 86400_000).toISOString() },
]

export interface DemoChangeRequest {
  id: string
  cr_no: string
  store_code: string
  store_name: string
  field_set: 'BASIC' | 'LICENSE' | 'CONTRACT' | 'STATUS'
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'EFFECTED' | 'ESCALATED'
  initiator: { user_id: string; name: string }
  current_approver: { user_id: string; name: string }
  submitted_at: string
  timeout_flags: { reminded_48h: boolean; escalated_72h: boolean }
  base_version: number
}

export const DEMO_CHANGE_REQUESTS: DemoChangeRequest[] = [
  { id: 'cr1', cr_no: 'CR-2026-0012', store_code: 'S1003', store_name: '上海103号店', field_set: 'BASIC', status: 'PENDING', initiator: { user_id: 'u-city01', name: '李城市' }, current_approver: { user_id: 'u-hq01', name: '王总部' }, submitted_at: new Date(Date.now() - 20 * 3600_000).toISOString(), timeout_flags: { reminded_48h: false, escalated_72h: false }, base_version: 3 },
  { id: 'cr2', cr_no: 'CR-2026-0011', store_code: 'S1009', store_name: '上海109号店', field_set: 'LICENSE', status: 'PENDING', initiator: { user_id: 'u-sm01', name: '陈建国' }, current_approver: { user_id: 'u-city01', name: '李城市' }, submitted_at: new Date(Date.now() - 50 * 3600_000).toISOString(), timeout_flags: { reminded_48h: true, escalated_72h: false }, base_version: 2 },
  { id: 'cr3', cr_no: 'CR-2026-0008', store_code: 'S1005', store_name: '杭州105号店', field_set: 'CONTRACT', status: 'ESCALATED', initiator: { user_id: 'u-city01', name: '李城市' }, current_approver: { user_id: 'u-hq01', name: '王总部' }, submitted_at: new Date(Date.now() - 80 * 3600_000).toISOString(), timeout_flags: { reminded_48h: true, escalated_72h: true }, base_version: 5 },
  { id: 'cr4', cr_no: 'CR-2026-0005', store_code: 'S1001', store_name: '上海101号店', field_set: 'CONTRACT', status: 'REJECTED', initiator: { user_id: 'u-sm01', name: '陈建国' }, current_approver: { user_id: 'u-city01', name: '李城市' }, submitted_at: new Date(Date.now() - 4 * 86400_000).toISOString(), timeout_flags: { reminded_48h: false, escalated_72h: false }, base_version: 7 },
  { id: 'cr5', cr_no: 'CR-2026-0002', store_code: 'S1002', store_name: '上海102号店', field_set: 'STATUS', status: 'EFFECTED', initiator: { user_id: 'u-hq01', name: '王总部' }, current_approver: { user_id: 'u-hq01', name: '王总部' }, submitted_at: new Date(Date.now() - 9 * 86400_000).toISOString(), timeout_flags: { reminded_48h: false, escalated_72h: false }, base_version: 4 },
]

export interface DemoAccount {
  id: string
  account: string
  name: string
  roles: string[]
  status: 'ACTIVE' | 'FROZEN'
  domain: 'internal' | 'external'
  store_code?: string
  expire_at?: string
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { id: 'u-hq01', account: 'admin', name: '王总部', roles: ['HQ_ADMIN'], status: 'ACTIVE', domain: 'internal' },
  { id: 'u-reg01', account: 'region', name: '张区域', roles: ['REGION_OPS'], status: 'ACTIVE', domain: 'internal' },
  { id: 'u-city01', account: 'city', name: '李城市', roles: ['CITY_OPS'], status: 'ACTIVE', domain: 'internal' },
  { id: 'u-sm01', account: 'store', name: '陈建国', roles: ['STORE_MANAGER'], status: 'ACTIVE', domain: 'internal', store_code: 'S1001' },
  { id: 'u-audit01', account: 'audit', name: '周审计', roles: ['AUDIT'], status: 'ACTIVE', domain: 'internal' },
  { id: 'u-legal01', account: 'legal', name: '郑法务', roles: ['LEGAL'], status: 'ACTIVE', domain: 'internal' },
  { id: 'u-fin01', account: 'finance', name: '吴财务', roles: ['FINANCE'], status: 'ACTIVE', domain: 'internal' },
  { id: 'u-frozen', account: 'frozen', name: '冻结账号', roles: ['CITY_OPS'], status: 'FROZEN', domain: 'internal' },
  { id: 'u-ext01', account: 'ext01', name: '加盟商A（上海101号店）', roles: ['EXT_STORE'], status: 'ACTIVE', domain: 'external', store_code: 'S1001', expire_at: '2027-06-30T23:59:59+08:00' },
]

export const DEMO_LOCAL_PASSWORD = 'Hq@2026'
export const DEMO_MFA_CODE = '123456'
export const DEMO_EXT_SMS_CODE = '888888'

/** 状态机合法流转集（PRD 4.5，12 条边；扩边待 D-06 拍板） */
export const STATUS_TRANSITIONS: Record<string, { to: StoreStatus; route: 'DIRECT' | 'APPROVAL'; required_role: string }[]> = {
  PREPARING: [
    { to: 'PENDING_OPEN', route: 'DIRECT', required_role: 'CITY_OPS' },
  ],
  PENDING_OPEN: [
    { to: 'OPEN', route: 'APPROVAL', required_role: 'CITY_OPS' },
    { to: 'PREPARING', route: 'DIRECT', required_role: 'CITY_OPS' },
  ],
  OPEN: [
    { to: 'RENOVATING', route: 'DIRECT', required_role: 'CITY_OPS' },
    { to: 'SUSPENDED', route: 'DIRECT', required_role: 'CITY_OPS' },
    { to: 'CLOSING', route: 'APPROVAL', required_role: 'REGION_OPS' },
  ],
  RENOVATING: [
    { to: 'OPEN', route: 'APPROVAL', required_role: 'CITY_OPS' },
    { to: 'CLOSING', route: 'APPROVAL', required_role: 'REGION_OPS' },
  ],
  SUSPENDED: [
    { to: 'OPEN', route: 'APPROVAL', required_role: 'CITY_OPS' },
    { to: 'CLOSING', route: 'APPROVAL', required_role: 'REGION_OPS' },
  ],
  CLOSING: [
    { to: 'CLOSED', route: 'DIRECT', required_role: 'HQ_ADMIN' },
  ],
  CLOSED: [
    { to: 'TERMINATED', route: 'APPROVAL', required_role: 'HQ_ADMIN' },
    { to: 'OPEN', route: 'APPROVAL', required_role: 'HQ_ADMIN' },
  ],
  TERMINATED: [],
}
