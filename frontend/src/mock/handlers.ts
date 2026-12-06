/**
 * Mock 业务处理器：覆盖业务语义强的端点（FE1-01 Mock 先行）。
 *
 * 行为对齐契约：
 * - 登录链路 40102/40103/40104/50301；SSO 故障演示兜底（AUTH-05 不提供绕过路径）
 * - 权限元数据按角色下发（routes/buttons/data_scope/field_permissions/roles），前端只消费不硬编码
 * - 数据范围 org_path 前缀过滤 + 敏感字段 "***"（后端脱敏口径，WBS FE 全局约束 2）
 * - 状态机流转集按 PRD 4.5 的 12 条边（扩边待 D-06 拍板，禁止前端自造）
 * - 查重口径「地址+品牌+客房数」+ 名称辅助（AC-02；原型内嵌 JS 规则不复制）
 */
import { ERROR_CODES } from '../api/error-codes'
import {
  DEMO_ACCOUNTS,
  DEMO_CHANGE_REQUESTS,
  DEMO_DICTS,
  DEMO_EXT_SMS_CODE,
  DEMO_LOCAL_PASSWORD,
  DEMO_MFA_CODE,
  DEMO_NOTIFICATIONS,
  DEMO_ORGS,
  DEMO_STORES,
  STATUS_TRANSITIONS,
  type DemoAccount,
  type DemoStore,
  type DemoDictItem,
} from './data'

export interface MockSession {
  token: string
  accountId: string
  account: string
  name: string
  roles: string[]
  domain: 'internal' | 'external'
  storeCode?: string
  expiresAt: number
}

export interface HandlerContext {
  pathParams: Record<string, string>
  query: URLSearchParams
  body: any
  session: MockSession | null
  /** 原始 Bearer token（注销等需要主动失效会话的端点使用） */
  token?: string
}

export interface HandlerResult {
  code: number
  message?: string
  data?: unknown
  /** 302 跳转（飞书授权入口 Mock 模拟 IdP 回跳）：由 server.ts 转为 Location 响应头 */
  redirect?: string
}

type MockHandler = (ctx: HandlerContext) => HandlerResult

// ---------------------------------------------------------------- 工具

function err(code: number, data?: unknown, message?: string): HandlerResult {
  return { code, message: message ?? ERROR_CODES[code]?.message ?? '操作失败', data }
}

function ok(data?: unknown): HandlerResult {
  return { code: 0, message: 'ok', data }
}

function paginate<T>(list: T[], page = 1, size = 20) {
  const p = Math.max(1, Number(page) || 1)
  const s = Math.min(200, Math.max(1, Number(size) || 20))
  return { total: list.length, page: p, size: s, list: list.slice((p - 1) * s, (p - 1) * s + s) }
}

function num(query: URLSearchParams, key: string): number | undefined {
  const v = query.get(key)
  return v === null || v === '' ? undefined : Number(v)
}

// ---------------------------------------------------------------- 角色 → 权限元数据（评审建议口径 §7，前端只消费）

interface RoleProfile {
  scope: { type: 'ALL' | 'REGION' | 'CITY' | 'STORE'; org_ids: string[]; description: string }
  routes: string[]
  buttons: string[]
  fields?: Record<string, 'FULL' | 'MASKED' | 'HIDDEN'>
}

const ALL_ROUTE_PERMISSIONS: { name: string; path: string; permission: string }[] = [
  { name: 'dashboard', path: '/dashboard', permission: 'dashboard:view' },
  { name: 'store-list', path: '/stores', permission: 'store:list' },
  { name: 'store-detail', path: '/stores/:code', permission: 'store:detail' },
  { name: 'license-list', path: '/licenses', permission: 'license:list' },
  { name: 'contract-list', path: '/contracts', permission: 'contract:list' },
  { name: 'approval-box', path: '/approvals', permission: 'approval:box' },
  { name: 'import-batch', path: '/import', permission: 'import:batch' },
  { name: 'integration-manage', path: '/integrations', permission: 'integration:manage' },
  { name: 'migration-manage', path: '/migration', permission: 'migration:manage' },
  { name: 'org-manage', path: '/orgs', permission: 'org:manage' },
  { name: 'dict-manage', path: '/dicts', permission: 'dict:manage' },
  { name: 'account-manage', path: '/accounts', permission: 'account:manage' },
  { name: 'audit-log', path: '/audit-logs', permission: 'audit:log' },
]

const ROLE_PROFILES: Record<string, RoleProfile> = {
  HQ_ADMIN: {
    scope: { type: 'ALL', org_ids: [], description: '数据范围：全集团' },
    routes: ALL_ROUTE_PERMISSIONS.map((r) => r.name),
    buttons: [
      'store:create', 'store:edit', 'store:export', 'store:import', 'store:logic-delete', 'status:transition',
      'license:manage', 'license:renewal', 'license:revoke', 'contract:manage', 'approval:approve', 'approval:delegate',
      'dict:manage', 'account:manage', 'org:manage', 'integration:manage', 'migration:manage', 'audit:export',
    ],
    fields: { annual_rent: 'FULL', manager_phone: 'FULL' },
  },
  REGION_OPS: {
    scope: { type: 'REGION', org_ids: ['org-r01'], description: '数据范围：华东大区' },
    routes: ['dashboard', 'store-list', 'store-detail', 'license-list', 'contract-list', 'approval-box'],
    buttons: ['store:create', 'store:edit', 'store:export', 'status:transition', 'license:manage', 'contract:manage', 'approval:approve'],
    fields: { annual_rent: 'MASKED', manager_phone: 'MASKED' },
  },
  CITY_OPS: {
    scope: { type: 'CITY', org_ids: ['org-c01'], description: '数据范围：上海城市公司' },
    routes: ['dashboard', 'store-list', 'store-detail', 'license-list', 'contract-list', 'approval-box'],
    buttons: ['store:create', 'store:edit', 'store:export', 'status:transition', 'license:manage', 'contract:manage', 'approval:approve'],
    fields: { annual_rent: 'MASKED', manager_phone: 'MASKED' },
  },
  STORE_MANAGER: {
    scope: { type: 'STORE', org_ids: ['S1001'], description: '数据范围：仅本人绑定门店 S1001' },
    routes: ['dashboard', 'store-list', 'store-detail', 'license-list', 'contract-list', 'approval-box'],
    buttons: ['store:edit', 'license:manage', 'approval:submit'],
    fields: { annual_rent: 'MASKED', manager_phone: 'MASKED' },
  },
  AUDIT: {
    scope: { type: 'ALL', org_ids: [], description: '数据范围：全集团（审计）' },
    routes: ['dashboard', 'store-list', 'store-detail', 'audit-log'],
    buttons: ['audit:export', 'store:export'],
    fields: { annual_rent: 'MASKED', manager_phone: 'MASKED' },
  },
  LEGAL: {
    scope: { type: 'ALL', org_ids: [], description: '数据范围：全集团（法务）' },
    routes: ['dashboard', 'store-list', 'store-detail', 'license-list', 'contract-list', 'approval-box'],
    buttons: ['license:manage', 'license:revoke', 'contract:manage', 'approval:approve'],
    fields: { annual_rent: 'FULL', manager_phone: 'MASKED' },
  },
  FINANCE: {
    scope: { type: 'ALL', org_ids: [], description: '数据范围：全集团（财务）' },
    routes: ['dashboard', 'store-list', 'store-detail', 'contract-list', 'approval-box'],
    buttons: ['contract:rent:view', 'approval:approve'],
    fields: { annual_rent: 'FULL', manager_phone: 'MASKED' },
  },
  EXT_STORE: {
    scope: { type: 'STORE', org_ids: ['S1001'], description: '数据范围：仅本店（加盟商）' },
    routes: ['store-list', 'store-detail', 'license-list', 'contract-list'],
    buttons: [],
    fields: { annual_rent: 'MASKED', manager_phone: 'HIDDEN', legal_person_id_card: 'HIDDEN' },
  },
  // HOTE-14 契约 D1：飞书首登自动建号授予内置默认角色 feishu_default（SELF 范围，仅工作台查看、无任何台账写权限）
  feishu_default: {
    scope: { type: 'STORE', org_ids: [], description: '数据范围：仅本人（飞书默认角色，最小权限）' },
    routes: ['dashboard'],
    buttons: [],
    fields: { annual_rent: 'MASKED', manager_phone: 'HIDDEN' },
  },
}

const DEFAULT_FIELD_PERMISSIONS: Record<string, 'FULL' | 'MASKED' | 'HIDDEN'> = {
  annual_rent: 'MASKED',
  manager_phone: 'MASKED',
}

// ---------------------------------------------------------------- 数据范围与脱敏

function roleProfileOf(session: MockSession | null): RoleProfile {
  const role = session?.roles[0] ?? 'CITY_OPS'
  return ROLE_PROFILES[role] ?? ROLE_PROFILES.CITY_OPS!
}

function scopeStore(session: MockSession | null, store: DemoStore): boolean {
  const { scope } = roleProfileOf(session)
  switch (scope.type) {
    case 'ALL':
      return true
    case 'REGION':
      return scope.org_ids.includes(store.region_org_id)
    case 'CITY':
      return scope.org_ids.includes(store.city_org_id)
    case 'STORE':
      return scope.org_ids.includes(store.code)
    default:
      return false
  }
}

function canSeeField(session: MockSession | null, field: string): boolean {
  const fields = roleProfileOf(session).fields ?? DEFAULT_FIELD_PERMISSIONS
  const perm = fields[field] ?? DEFAULT_FIELD_PERMISSIONS[field] ?? 'MASKED'
  return perm === 'FULL'
}

const TAG_LABELS: Record<string, string> = {
  LICENSE_EXPIRED: '证照已过期',
  LICENSE_MISSING: '证照缺失',
  LICENSE_RENEWING: '换证办理中',
  CONTRACT_EXPIRED_NO_RENEWAL: '合同到期未续约',
}

function tagObjects(store: DemoStore) {
  return store.compliance_tags.map((code) => ({ code, label: TAG_LABELS[code] ?? code, since: store.updated_at }))
}

function toListItem(session: MockSession | null, s: DemoStore) {
  return {
    code: s.code,
    name: s.name,
    brand_code: s.brand_code,
    business_mode: s.business_mode,
    region_org_id: s.region_org_id,
    city_org_id: s.city_org_id,
    city_name: s.city_name,
    status: s.status,
    room_count: s.room_count,
    address: s.address,
    manager_name: s.manager_name,
    manager_phone: canSeeField(session, 'manager_phone') ? s.manager_phone : '***',
    compliance_tags: tagObjects(s),
    version: s.version,
    updated_at: s.updated_at,
  }
}

function toDetail(session: MockSession | null, s: DemoStore) {
  const transitions = STATUS_TRANSITIONS[s.status] ?? []
  return {
    ...toListItem(session, s),
    former_names: s.former_names,
    org_path: s.org_path,
    management_company: s.management_company,
    province: s.province,
    city: s.city,
    district: s.district,
    star_level: s.star_level,
    opening_date: s.opening_date,
    allowed_status_targets: transitions.map((t) => ({
      to_status: t.to,
      route: t.route,
      required_role: t.required_role,
      preconditions_met: t.to === 'OPEN' ? s.compliance_tags.every((c) => c !== 'LICENSE_MISSING') : true,
      missing_items:
        t.to === 'OPEN' && s.compliance_tags.includes('LICENSE_MISSING')
          ? ['营业执照（核心证照缺失）']
          : [],
    })),
  }
}

function findStore(code: string): DemoStore | undefined {
  return DEMO_STORES.find((s) => s.code === code)
}

// ---------------------------------------------------------------- 会话侧存储（token ↔ 会话；token 隔离内部/外部域）

/** 有效会话表（内存态，仅 Mock 运行时存在） */
export const mockSessions = new Map<string, MockSession>()

/** 登录中间态：login_token → 账号（仅可调 1.2 MFA，访问业务接口 → 40101） */
const loginTokens = new Map<string, { accountId: string; expiresAt: number }>()

/**
 * HOTE-14 飞书 OAuth state 表（内存态，Mock 模拟服务端 oauth_state 表）：
 * authorize 生成 state 并落 redirect_url；callback 按 state 原子一次性消费并取回 redirect_url。
 * 契约 D4：state 服务端生成 + 原子一次性消费；D5：redirect_url 随 state 落库、成功后原样返回。
 */
interface FeishuStateRecord {
  redirectUrl: string
  expiresAt: number
  consumed: boolean
}
const feishuStates = new Map<string, FeishuStateRecord>()

/** 回调页自测用：state 前缀映射到后端错误分支（契约 §7.2 错误码表），便于纯函数/组件测试逐分支覆盖 */
const FEISHU_SCENARIO_BY_STATE: Record<string, number> = {
  'mock-state-invalid': 40107,
  'mock-state-replay': 40107,
  'mock-code-invalid': 40108,
  'mock-frozen': 40103,
  'mock-no-role': 40307,
  'mock-unavailable': 50301,
  'mock-rate-limited': 42901,
}

/** 供自测构造「已授权」state（跳过 302 直接测 callback 成功路径） */
export function seedFeishuState(state: string, redirectUrl = '/dashboard', opts: { consumed?: boolean; expired?: boolean } = {}): void {
  feishuStates.set(state, {
    redirectUrl,
    expiresAt: Date.now() + (opts.expired ? -1000 : 300_000),
    consumed: opts.consumed ?? false,
  })
}

function issueSession(acc: DemoAccount, domain: 'internal' | 'external'): string {
  const token = `tok-${domain}-${acc.id}-${Math.random().toString(36).slice(2, 10)}`
  mockSessions.set(token, {
    token,
    accountId: acc.id,
    account: acc.account,
    name: acc.name,
    roles: acc.roles,
    domain,
    storeCode: acc.store_code,
    expiresAt: Date.now() + 8 * 3600_000,
  })
  return token
}

/** server.ts 按 Bearer token 解析会话；过期即清除（40101） */
export function getSessionByToken(token: string | undefined): MockSession | null {
  if (!token) return null
  const s = mockSessions.get(token)
  if (!s) return null
  if (s.expiresAt < Date.now()) {
    mockSessions.delete(token)
    return null
  }
  return s
}

// ---------------------------------------------------------------- 端点处理器

export const builtinHandlers: Record<string, MockHandler> = {
  // ---- 1.1 本地登录：40102 凭据错误 / 40103 冻结；外部账号不允许走内部通道（防枚举统一 40102）
  login(ctx) {
    const { account, password } = ctx.body ?? {}
    const acc = DEMO_ACCOUNTS.find((a) => a.account === account && a.domain === 'internal')
    if (!acc || password !== DEMO_LOCAL_PASSWORD) return err(40102)
    if (acc.status === 'FROZEN') return err(40103)
    const loginToken = `lt-${Math.random().toString(36).slice(2, 12)}`
    loginTokens.set(loginToken, { accountId: acc.id, expiresAt: Date.now() + 5 * 60_000 })
    return ok({
      login_token: loginToken,
      mfa_required: true,
      user: { id: acc.id, name: acc.name, roles: acc.roles, account: acc.account },
      expires_in: 300,
    })
  },

  // ---- 1.2 MFA 第二步：login_token 无效/过期 → 40101；动态码错 → 40104
  verifyMfa(ctx) {
    const { login_token, mfa_code } = ctx.body ?? {}
    const pending = loginTokens.get(login_token)
    if (!pending || pending.expiresAt < Date.now()) {
      loginTokens.delete(login_token)
      return err(40101, undefined, '登录中间态已失效，请重新登录')
    }
    if (mfa_code !== DEMO_MFA_CODE) return err(40104)
    loginTokens.delete(login_token)
    const acc = DEMO_ACCOUNTS.find((a) => a.id === pending.accountId)!
    return ok({ token: issueSession(acc, 'internal'), expires_in: 8 * 3600, user: { id: acc.id, name: acc.name, roles: acc.roles, account: acc.account } })
  },

  // ---- 1.7 外部短信验证码：防枚举，不提示账号是否存在
  sendSmsCode() {
    return ok({ expires_in: 300 })
  },

  // ---- 1.8 外部账号登录：验证码错/账号不存在 → 40102；冻结/到期 → 40103
  extLogin(ctx) {
    const { account, sms_code } = ctx.body ?? {}
    const acc = DEMO_ACCOUNTS.find((a) => a.account === account && a.domain === 'external')
    if (!acc || sms_code !== DEMO_EXT_SMS_CODE) return err(40102)
    if (acc.status === 'FROZEN') return err(40103)
    return ok({
      token: issueSession(acc, 'external'),
      expires_in: 8 * 3600,
      store_code: acc.store_code,
      account_expire_at: acc.expire_at,
    })
  },

  // ---- 1.3 SSO：Mock 演示故障兜底路径（50301，仅本地账号+MFA 入口，AUTH-05）
  ssoLogin() {
    return err(50301)
  },

  // ---- 1.4 SSO 回跳：Mock 无 IdP 断言 → 40101（评审确认口径）
  ssoCallback() {
    return err(40101, undefined, 'SSO 断言无效')
  },

  // ---- HOTE-14 7.1 飞书授权入口：模拟服务端生成 state 落库 + 302 到「前端回调页」
  //      （真实联调时后端 302 到 accounts.feishu.cn；Mock 无 IdP，直接回跳本站回调页并带上 mock code/state）
  feishuAuthorize(ctx) {
    const raw = ctx.query.get('redirect_url') ?? '/dashboard'
    // D5 防开放跳转：仅接受本站相对路径（以 / 开头且非 //），非法 → 40001
    const redirectUrl = raw.startsWith('/') && !raw.startsWith('//') ? raw : ''
    if (!redirectUrl) return err(40001)
    const state = `fs-state-${Math.random().toString(36).slice(2, 12)}`
    feishuStates.set(state, { redirectUrl, expiresAt: Date.now() + 300_000, consumed: false })
    // 回调页地址由前端路由持有；Mock 用相对 Location，浏览器据当前 origin 解析
    const query = new URLSearchParams({ code: `fs-code-${Math.random().toString(36).slice(2, 12)}`, state })
    return { code: 0, redirect: `/login/feishu/callback?${query.toString()}` }
  },

  // ---- HOTE-14 7.2 飞书回调：原子消费 state → 换登录态（Mock 合成）
  //      错误分支按契约 §7.2 错误码表；state 前缀承载自测场景（见 FEISHU_SCENARIO_BY_STATE）
  feishuCallback(ctx) {
    const { code, state } = ctx.body ?? {}
    if (!code || !state) return err(40001)

    // 场景注入优先（便于逐分支自测，不依赖前置 authorize）
    const scenario = FEISHU_SCENARIO_BY_STATE[String(state)]
    if (scenario) return err(scenario)

    const record = feishuStates.get(String(state))
    // 原子一次性消费：不存在 / 过期 / 已消费 → 40107
    if (!record || record.consumed || record.expiresAt < Date.now()) return err(40107)
    record.consumed = true

    // 签发飞书默认角色的最小权限会话（与本地登录共用 mockSessions / getSessionByToken 鉴权链）
    const token = `tok-internal-feishu-${Math.random().toString(36).slice(2, 10)}`
    const user = { id: 'u-feishu-001', name: '飞书演示用户', roles: ['feishu_default'] }
    mockSessions.set(token, {
      token,
      accountId: user.id,
      account: 'fs_mock_user',
      name: user.name,
      roles: user.roles,
      domain: 'internal',
      expiresAt: Date.now() + 8 * 3600_000,
    })
    return ok({
      access_token: token,
      token_type: 'Bearer',
      expires_in: 8 * 3600,
      user,
      is_new_account: true,
      redirect_url: record.redirectUrl,
    })
  },

  // ---- 1.5 注销：token 立即失效，后续请求 40101（AUTH-06）
  logout(ctx) {
    if (ctx.token) mockSessions.delete(ctx.token)
    return ok({})
  },

  // ---- 1.6 权限元数据（前端路由/按钮/数据范围唯一依据）
  getPermissions(ctx) {
    if (!ctx.session) return err(40101)
    const profile = roleProfileOf(ctx.session)
    return ok({
      routes: ALL_ROUTE_PERMISSIONS.filter((r) => profile.routes.includes(r.name)),
      buttons: profile.buttons,
      data_scope: { type: profile.scope.type, org_ids: profile.scope.org_ids, description: profile.scope.description },
      field_permissions: { ...DEFAULT_FIELD_PERMISSIONS, ...(profile.fields ?? {}) },
      roles: ctx.session.roles,
    })
  },

  // ---- 4.1 门店列表：筛选 + 数据范围 + 分页 + 脱敏
  listStores(ctx) {
    if (!ctx.session) return err(40101)
    const q = ctx.query
    const kw = (q.get('keyword') ?? '').trim().toLowerCase()
    let list = DEMO_STORES.filter((s) => scopeStore(ctx.session, s))
    if (kw) {
      list = list.filter(
        (s) =>
          s.code.toLowerCase().includes(kw) ||
          s.name.toLowerCase().includes(kw) ||
          s.address.toLowerCase().includes(kw),
      )
    }
    const code = q.get('code')
    const name = q.get('name')
    const brand = q.get('brand')
    const mode = q.get('business_mode')
    const region = q.get('region_org_id')
    const city = q.get('city_org_id')
    const status = q.get('status')
    const tag = q.get('compliance_tag')
    if (code) list = list.filter((s) => s.code === code)
    if (name) list = list.filter((s) => s.name.toLowerCase().includes(name.toLowerCase()))
    if (brand) list = list.filter((s) => s.brand_code === brand)
    if (mode) list = list.filter((s) => s.business_mode === mode)
    if (region) list = list.filter((s) => s.region_org_id === region)
    if (city) list = list.filter((s) => s.city_org_id === city)
    if (status) list = list.filter((s) => s.status === status)
    if (tag) list = list.filter((s) => s.compliance_tags.includes(tag as never))
    list = [...list].sort((a, b) => a.code.localeCompare(b.code))
    const page = paginate(list, num(q, 'page'), num(q, 'size'))
    const profile = roleProfileOf(ctx.session)
    return ok({
      ...page,
      list: page.list.map((s) => toListItem(ctx.session, s)),
      data_scope: { type: profile.scope.type, org_ids: profile.scope.org_ids, description: profile.scope.description },
    })
  },

  // ---- 4.2 查重：地址+品牌+客房数 相似口径 + 名称辅助（AC-02）
  checkStoreDuplicate(ctx) {
    const b = ctx.body ?? {}
    const address = String(b.address ?? '').trim()
    const brand = String(b.brand_code ?? '').trim()
    const rooms = Number(b.room_count ?? -1)
    const name = String(b.name ?? '').trim()
    const similar = DEMO_STORES.filter((s) => {
      const keyHit = s.address === address && s.brand_code === brand && s.room_count === rooms
      const nameHit = !!name && (s.name === name || s.former_names.includes(name))
      return keyHit || nameHit
    })
    if (similar.length === 0) return ok({ hit: false, similar_stores: [] })
    return ok({
      hit: true,
      similar_stores: similar.slice(0, 5).map((s) => ({
        code: s.code,
        name: s.name,
        address: s.address,
        brand_code: s.brand_code,
        room_count: s.room_count,
        similarity: keyHitScore(s, { address, brand, rooms }),
      })),
    })
  },

  // ---- 4.3 建档：40001 必填缺失 / 40901 名称冲突 / 40917 相似确认
  createStore(ctx) {
    if (!ctx.session) return err(40101)
    const b = ctx.body ?? {}
    const required: [string, string][] = [
      ['name', '门店名称'],
      ['brand_code', '品牌'],
      ['business_mode', '经营模式'],
      ['region_org_id', '归属大区'],
      ['city_org_id', '归属城市公司'],
      ['management_company', '管理公司'],
      ['address', '详细地址'],
    ]
    const fieldErrors = required.filter(([k]) => !b[k]).map(([k, label]) => ({ field: k, reason: `${label}不能为空` }))
    if (fieldErrors.length) return err(40001, { field_errors: fieldErrors })

    const name = String(b.name)
    if (DEMO_STORES.some((s) => s.name === name)) return err(40901)
    const dup = DEMO_STORES.find(
      (s) => s.address === b.address && s.brand_code === b.brand_code && s.room_count === Number(b.room_count ?? -1),
    )
    if (dup && !b.duplicate_confirmed) {
      return err(40917, {
        similar_stores: [
          { code: dup.code, name: dup.name, address: dup.address, brand_code: dup.brand_code, room_count: dup.room_count, similarity: 0.95 },
        ],
      })
    }
    const nextSeq = 2000 + DEMO_STORES.filter((s) => s.code.startsWith('S2')).length + 1
    const store: DemoStore = {
      code: `S${nextSeq}`,
      name,
      brand_code: b.brand_code,
      business_mode: b.business_mode,
      region_org_id: b.region_org_id,
      city_org_id: b.city_org_id,
      city_name: '上海',
      status: 'PREPARING',
      room_count: Number(b.room_count ?? 0),
      address: b.address,
      manager_name: b.manager_name ?? '',
      manager_phone: b.manager_phone ?? '',
      compliance_tags: [],
      version: 1,
      updated_at: new Date().toISOString(),
      org_path: '/集团总部/华东大区/上海城市公司',
      management_company: b.management_company,
      province: b.province ?? '上海市',
      city: b.city ?? '上海市',
      district: b.district ?? '浦东新区',
      star_level: b.star_level ?? 'THREE_STAR',
      opening_date: null,
      former_names: [],
    }
    DEMO_STORES.push(store)
    return ok({ code: b.draft ? null : store.code, version: 1, status: store.status })
  },

  // ---- 4.4 门店详情：40401 不存在 / 40302 越权 / 敏感字段 ***
  getStoreDetail(ctx) {
    if (!ctx.session) return err(40101)
    const store = findStore(ctx.pathParams.code)
    if (!store) return err(40401)
    if (!scopeStore(ctx.session, store)) return err(40302)
    return ok(toDetail(ctx.session, store))
  },

  // ---- 4.5 非关键字段直改：40305 已关闭 / 40905 版本冲突
  updateStore(ctx) {
    if (!ctx.session) return err(40101)
    const store = findStore(ctx.pathParams.code)
    if (!store) return err(40401)
    if (!scopeStore(ctx.session, store)) return err(40302)
    if (store.status === 'CLOSED' || store.status === 'TERMINATED') return err(40305)
    if (ctx.body?.base_version !== undefined && Number(ctx.body.base_version) !== store.version) {
      return err(40905, { current_version: store.version })
    }
    const patch = ctx.body ?? {}
    for (const key of ['business_area', 'building_area', 'meeting_room_count', 'parking_count', 'longitude', 'latitude', 'star_level', 'customer_segment', 'manager_name', 'manager_phone']) {
      if (patch[key] !== undefined) (store as unknown as Record<string, unknown>)[key] = patch[key]
    }
    store.version += 1
    store.updated_at = new Date().toISOString()
    return ok({ code: store.code, version: store.version })
  },

  // ---- 9.1 状态流转选项：按 PRD 4.5 配置 + 前置满足度
  getStoreStatusOptions(ctx) {
    if (!ctx.session) return err(40101)
    const store = findStore(ctx.pathParams.code)
    if (!store) return err(40401)
    if (!scopeStore(ctx.session, store)) return err(40302)
    return ok({ current_status: store.status, targets: toDetail(ctx.session, store).allowed_status_targets })
  },

  // ---- 9.2 状态流转：40906 非法流转 / 40907 前置缺失；APPROVAL 路由生成变更单（Mock 直接生效演示）
  createStoreStatusTransition(ctx) {
    if (!ctx.session) return err(40101)
    const store = findStore(ctx.pathParams.code)
    if (!store) return err(40401)
    if (!scopeStore(ctx.session, store)) return err(40302)
    const b = ctx.body ?? {}
    if (!b.to_status || !b.reason || !b.effective_date) {
      return err(40001, {
        field_errors: [
          ...(b.to_status ? [] : [{ field: 'to_status', reason: '目标状态不能为空' }]),
          ...(b.reason ? [] : [{ field: 'reason', reason: '变更原因不能为空' }]),
          ...(b.effective_date ? [] : [{ field: 'effective_date', reason: '生效日期不能为空' }]),
        ],
      })
    }
    const edge = (STATUS_TRANSITIONS[store.status] ?? []).find((t) => t.to === b.to_status)
    if (!edge) {
      return err(40906, { allowed_targets: (STATUS_TRANSITIONS[store.status] ?? []).map((t) => t.to) })
    }
    if (b.to_status === 'OPEN' && store.compliance_tags.includes('LICENSE_MISSING')) {
      return err(40907, { missing_items: [{ item: '营业执照', reason: '核心证照缺失，开业前置校验未通过' }] })
    }
    const from = store.status
    store.status = b.to_status
    store.version += 1
    store.updated_at = new Date().toISOString()
    if (b.to_status === 'OPEN' && !store.opening_date) store.opening_date = String(b.effective_date)
    return ok({ version: store.version, event_id: `evt-${store.code}-${store.version}`, from_status: from, route: edge.route })
  },

  // ---- 9.5 合规异常标记
  getStoreTags(ctx) {
    if (!ctx.session) return err(40101)
    const store = findStore(ctx.pathParams.code)
    if (!store) return err(40401)
    if (!scopeStore(ctx.session, store)) return err(40302)
    return ok({ tags: tagObjects(store) })
  },

  // ---- 9.3 生命周期事件（只读；Mock 按门店合成两条演示事件）
  listLifecycleEvents(ctx) {
    if (!ctx.session) return err(40101)
    const store = findStore(ctx.pathParams.code)
    if (!store) return err(40401)
    if (!scopeStore(ctx.session, store)) return err(40302)
    return ok({
      total: 2,
      page: 1,
      size: 20,
      list: [
        {
          id: `evt-${store.code}-1`,
          store_code: store.code,
          type: 'STATUS_CHANGE',
          from_status: null,
          to_status: 'PREPARING',
          content: '门店建档完成，进入筹建状态',
          operator: { user_id: 'u-hq01', name: '王总部' },
          effective_date: String(store.updated_at).slice(0, 10),
          occurred_at: store.updated_at,
          source_ref: null,
        },
        {
          id: `evt-${store.code}-2`,
          store_code: store.code,
          type: 'REMARK',
          from_status: null,
          to_status: null,
          content: 'Mock 演示备注：门店档案已同步至主数据平台',
          operator: { user_id: ctx.session.accountId, name: ctx.session.name },
          effective_date: new Date().toISOString().slice(0, 10),
          occurred_at: new Date().toISOString(),
          source_ref: null,
        },
      ],
    })
  },

  // ---- 12.5 工作台汇总（按数据范围聚合）
  getDashboardSummary(ctx) {
    if (!ctx.session) return err(40101)
    const scoped = DEMO_STORES.filter((s) => scopeStore(ctx.session, s))
    const byStatus: Record<string, number> = {}
    for (const s of scoped) byStatus[s.status] = (byStatus[s.status] ?? 0) + 1
    for (const key of ['PREPARING', 'PENDING_OPEN', 'OPEN', 'RENOVATING', 'SUSPENDED', 'CLOSING', 'CLOSED', 'TERMINATED']) {
      byStatus[key] = byStatus[key] ?? 0
    }
    const pending = DEMO_CHANGE_REQUESTS.filter((c) => c.status === 'PENDING' || c.status === 'ESCALATED')
    return ok({
      store_total: scoped.length,
      by_status: byStatus,
      expiring_licenses: scoped.filter((s) => s.compliance_tags.includes('LICENSE_EXPIRED') || s.compliance_tags.includes('LICENSE_RENEWING')).length,
      compliance_abnormal: scoped.filter((s) => s.compliance_tags.length > 0).length,
      pending_approvals: pending.length,
      recent_activities: scoped
        .slice(0, 5)
        .map((s) => ({
          type: 'STORE_UPDATE',
          store_code: s.code,
          store_name: s.name,
          content: `门店档案更新（v${s.version}）：${s.city_name}·${s.status}`,
          occurred_at: s.updated_at,
        })),
    })
  },

  // ---- 13.1 通知列表
  listNotifications(ctx) {
    if (!ctx.session) return err(40101)
    const readParam = ctx.query.get('read')
    let list = DEMO_NOTIFICATIONS
    if (readParam === 'true') list = list.filter((n) => n.read)
    if (readParam === 'false') list = list.filter((n) => !n.read)
    const page = paginate(list, num(ctx.query, 'page'), num(ctx.query, 'size'))
    return ok({ ...page, unread_count: DEMO_NOTIFICATIONS.filter((n) => !n.read).length })
  },

  // ---- 13.2 标记已读：他人通知 → 40302（Mock 仅演示不存在分支）
  markNotificationRead(ctx) {
    if (!ctx.session) return err(40101)
    const n = DEMO_NOTIFICATIONS.find((x) => x.id === ctx.pathParams.id)
    if (!n) return err(40401)
    n.read = true
    return ok({ unread_count: DEMO_NOTIFICATIONS.filter((x) => !x.read).length })
  },

  // ---- 3.1 字典项列表（全局共享）
  listDictItems(ctx) {
    const items = DEMO_DICTS[ctx.pathParams.type]
    if (!items) return err(40401, undefined, `字典类型未配置：${ctx.pathParams.type}`)
    // 契约：include_disabled=true 才返回停用项，默认仅启用项
    const includeDisabled = ctx.query.get('include_disabled')
    let list: DemoDictItem[] = items
    if (includeDisabled !== 'true') list = list.filter((d) => d.status === 'ENABLED')
    return ok(paginate(list, num(ctx.query, 'page'), num(ctx.query, 'size')))
  },

  // ---- 3.2 新增字典项：40909 编码重复 / 40301 非管理员（权限由拦截器层校验，Mock 按 X-Mock-Scenario 注入）
  createDictItem(ctx) {
    const items = DEMO_DICTS[ctx.pathParams.type]
    if (!items) return err(40401)
    const b = ctx.body ?? {}
    if (!b.code || !b.name) {
      return err(40001, {
        field_errors: [...(b.code ? [] : [{ field: 'code', reason: '编码不能为空' }]), ...(b.name ? [] : [{ field: 'name', reason: '名称不能为空' }])],
      })
    }
    if (items.some((d) => d.code === b.code)) return err(40909)
    const item: DemoDictItem = {
      id: `d-${Math.random().toString(36).slice(2, 8)}`,
      type: ctx.pathParams.type,
      code: String(b.code),
      name: String(b.name),
      sort: items.length + 1,
      status: 'ENABLED',
      extra: b.extra,
    }
    items.push(item)
    return ok(item)
  },

  // ---- 3.3 更新字典项：停用不影响存量引用
  updateDictItem(ctx) {
    const items = DEMO_DICTS[ctx.pathParams.type]
    if (!items) return err(40401)
    const item = items.find((d) => d.id === ctx.pathParams.id)
    if (!item) return err(40401)
    const b = ctx.body ?? {}
    if (b.name !== undefined) item.name = String(b.name)
    if (b.sort !== undefined) item.sort = Number(b.sort)
    if (b.status !== undefined) item.status = b.status === 'DISABLED' ? 'DISABLED' : 'ENABLED'
    return ok(item)
  },

  // ---- 2.1 组织树（按范围裁剪演示：全量返回，树节点含 org_path）
  listOrgs() {
    return ok({ tree: DEMO_ORGS })
  },

  // ---- 10.1 变更单列表（box：todo/done/mine）
  listChangeRequests(ctx) {
    if (!ctx.session) return err(40101)
    const box = ctx.query.get('box') ?? 'todo'
    const status = ctx.query.get('status')
    const storeCode = ctx.query.get('store_code')
    let list = DEMO_CHANGE_REQUESTS
    if (box === 'todo') list = list.filter((c) => c.current_approver.user_id === ctx.session!.accountId && (c.status === 'PENDING' || c.status === 'ESCALATED'))
    if (box === 'done') list = list.filter((c) => c.current_approver.user_id === ctx.session!.accountId && (c.status === 'APPROVED' || c.status === 'REJECTED' || c.status === 'EFFECTED'))
    if (box === 'mine') list = list.filter((c) => c.initiator.user_id === ctx.session!.accountId)
    if (status) list = list.filter((c) => c.status === status)
    if (storeCode) list = list.filter((c) => c.store_code === storeCode)
    const page = paginate(list, num(ctx.query, 'page'), num(ctx.query, 'size'))
    return ok({
      ...page,
      list: page.list.map((c) => ({
        id: c.id,
        cr_no: c.cr_no,
        store_code: c.store_code,
        store_name: c.store_name,
        field_set: c.field_set,
        status: c.status,
        initiator: c.initiator,
        current_approver: c.current_approver,
        submitted_at: c.submitted_at,
        timeout_flags: c.timeout_flags,
        base_version: c.base_version,
      })),
    })
  },

  // ---- 12.4 全局搜索：门店/变更单（每类 ≤8 条，FE2-11 消费）
  globalSearch(ctx) {
    if (!ctx.session) return err(40101)
    const kw = (ctx.query.get('keyword') ?? '').trim().toLowerCase()
    if (!kw) return ok({ stores: [], licenses: [], change_requests: [] })
    const stores = DEMO_STORES
      .filter((s) => scopeStore(ctx.session, s))
      .filter((s) => s.code.toLowerCase().includes(kw) || s.name.toLowerCase().includes(kw))
      .slice(0, 8)
      .map((s) => ({ code: s.code, name: s.name, status: s.status, city_name: s.city_name }))
    const changeRequests = DEMO_CHANGE_REQUESTS
      .filter((c) => c.cr_no.toLowerCase().includes(kw) || c.store_name.toLowerCase().includes(kw))
      .slice(0, 8)
      .map((c) => ({ id: c.id, cr_no: c.cr_no, store_name: c.store_name, field_set: c.field_set, status: c.status }))
    return ok({ stores, licenses: [], change_requests: changeRequests })
  },
}

/** 相似度演示值：关键字段全命中 0.95，名称命中 0.85 */
function keyHitScore(s: DemoStore, input: { address: string; brand: string; rooms: number }): number {
  return s.address === input.address && s.brand_code === input.brand && s.room_count === input.rooms ? 0.95 : 0.85
}

/** 供 server.ts 注入 schema 合成器的 handlers 数量探测（测试用） */
export const BUILTIN_HANDLER_IDS = Object.keys(builtinHandlers)
