/**
 * Mock 引擎与鉴权/错误处理框架测试（纯函数 handleMockRequest，无需起 dev server）。
 * 覆盖：登录链路 40102/40103/40104、域隔离 40101、HMAC 40106、X-Mock-Scenario 注入（§6 附加结构）、
 * 权限元数据 1.6 按角色下发、数据范围过滤 + 脱敏、状态机 40906/40001、版本冲突 40905、只读 40305。
 */
import { describe, expect, it } from 'vitest'
import { handleMockRequest } from '@/mock/server'

const BASE = '/api/admin/v1'
const PWD = 'Hq@2026'
const MFA = '123456'
const SMS = '888888'

interface ReqOpts {
  body?: unknown
  token?: string
  headers?: Record<string, string>
}

function req(method: string, path: string, opts: ReqOpts = {}) {
  return {
    method,
    url: `${BASE}${path}`,
    body: opts.body,
    headers: { ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}), ...opts.headers },
  }
}

function code(res: { body: { code: number } }): number {
  return res.body.code
}

function data<T>(res: { body: { data?: unknown } }): T {
  return res.body.data as T
}

/** 内部账号完整登录链路（1.1 → 1.2），返回 Bearer token */
function loginInternal(account: string, password = PWD): string {
  const r1 = handleMockRequest(req('post', '/auth/login', { body: { account, password } }))
  expect(code(r1)).toBe(0)
  const loginToken = data<{ login_token: string }>(r1).login_token
  const r2 = handleMockRequest(req('post', '/auth/mfa', { body: { login_token: loginToken, mfa_code: MFA } }))
  expect(code(r2)).toBe(0)
  return data<{ token: string }>(r2).token
}

function loginExternal(account = 'ext01'): string {
  const r = handleMockRequest(req('post', '/ext-auth/login', { body: { account, sms_code: SMS } }))
  expect(code(r)).toBe(0)
  return data<{ token: string }>(r).token
}

describe('信封与 HTTP 状态映射', () => {
  it('成功信封 code=0/status=200 且携带 trace_id', () => {
    const res = handleMockRequest(req('post', '/auth/login', { body: { account: 'admin', password: PWD } }))
    expect(res.status).toBe(200)
    expect(res.body.code).toBe(0)
    expect(res.body.trace_id).toBeTruthy()
  })

  it('业务错误码前 3 位 = HTTP 状态（40001→400 / 40102→401 / 40917→409）', () => {
    expect(handleMockRequest(req('post', '/auth/login', { body: { account: 'admin', password: 'bad' } })).status).toBe(401)
    const emptyCreate = handleMockRequest(req('post', '/stores', { body: {}, token: loginInternal('admin') }))
    expect(emptyCreate.status).toBe(400)
    expect(code(emptyCreate)).toBe(40001)
    const dup = handleMockRequest(req('post', '/stores', {
      body: { name: '上海101号店', brand_code: 'JJ', business_mode: 'DIRECT', region_org_id: 'org-r01', city_org_id: 'org-c01', management_company: 'X', address: 'x' },
      token: loginInternal('admin'),
    }))
    expect(dup.status).toBe(409)
    expect(code(dup)).toBe(40901)
  })

  it('未注册契约路径 → 40401', () => {
    const res = handleMockRequest(req('get', '/no-such-path'))
    expect(code(res)).toBe(40401)
  })
})

describe('登录链路（1.1/1.2/1.7/1.8）', () => {
  it('密码错误 → 40102；冻结账号 → 40103', () => {
    expect(code(handleMockRequest(req('post', '/auth/login', { body: { account: 'admin', password: 'wrong' } })))).toBe(40102)
    expect(code(handleMockRequest(req('post', '/auth/login', { body: { account: 'frozen', password: PWD } })))).toBe(40103)
  })

  it('第一步返回 login_token 且 mfa_required 恒为 true', () => {
    const res = handleMockRequest(req('post', '/auth/login', { body: { account: 'admin', password: PWD } }))
    const d = data<{ login_token: string; mfa_required: boolean }>(res)
    expect(d.mfa_required).toBe(true)
    expect(d.login_token).toBeTruthy()
  })

  it('MFA 动态码错误 → 40104；login_token 无效 → 40101', () => {
    const r1 = handleMockRequest(req('post', '/auth/login', { body: { account: 'admin', password: PWD } }))
    const lt = data<{ login_token: string }>(r1).login_token
    expect(code(handleMockRequest(req('post', '/auth/mfa', { body: { login_token: lt, mfa_code: '000000' } })))).toBe(40104)
    expect(code(handleMockRequest(req('post', '/auth/mfa', { body: { login_token: 'lt-fake', mfa_code: MFA } })))).toBe(40101)
  })

  it('外部短信验证码错误 → 40102；正确登录返回绑定门店', () => {
    expect(code(handleMockRequest(req('post', '/ext-auth/sms-code', { body: { account: 'ext01' } })))).toBe(0)
    expect(code(handleMockRequest(req('post', '/ext-auth/login', { body: { account: 'ext01', sms_code: '000000' } })))).toBe(40102)
    const res = handleMockRequest(req('post', '/ext-auth/login', { body: { account: 'ext01', sms_code: SMS } }))
    expect(data<{ store_code: string }>(res).store_code).toBe('S1001')
  })
})

describe('会话与鉴权通道', () => {
  it('未登录访问业务接口 → 40101；伪造 token → 40101', () => {
    expect(code(handleMockRequest(req('get', '/stores')))).toBe(40101)
    expect(code(handleMockRequest(req('get', '/stores', { token: 'tok-forged' })))).toBe(40101)
  })

  it('注销后 token 立即失效（AUTH-06）', () => {
    const token = loginInternal('admin')
    expect(code(handleMockRequest(req('post', '/auth/logout', { token })))).toBe(0)
    expect(code(handleMockRequest(req('get', '/stores', { token })))).toBe(40101)
  })

  it('内部/外部域隔离：外部 token 调内部接口 → 40101', () => {
    const extToken = loginExternal()
    const res = handleMockRequest(req('get', '/accounts', { token: extToken }))
    expect(code(res)).toBe(40101)
    expect(res.body.message).toContain('域隔离')
  })

  it('HMAC 三头缺失 → 40106；三头齐全放行', () => {
    expect(code(handleMockRequest({ method: 'get', url: '/open-api/v1/events' }))).toBe(40106)
    const okRes = handleMockRequest({
      method: 'get',
      url: '/open-api/v1/events',
      headers: { 'x-client-id': 'demo', 'x-timestamp': '1', 'x-signature': 'demo' },
    })
    expect(code(okRes)).toBe(0)
  })
})

describe('X-Mock-Scenario 错误注入（规范 §6 data 附加结构）', () => {
  const cases: [number, string][] = [
    [40001, 'field_errors'],
    [40902, 'occupied_store_code'],
    [40904, 'pending_request_id'],
    [40906, 'allowed_targets'],
    [40907, 'missing_items'],
    [40913, 'failed_conditions'],
    [40917, 'similar_stores'],
  ]
  it.each(cases)('注入 %i 附带 data.%s', (scenario, key) => {
    const res = handleMockRequest(req('get', '/stores', { headers: { 'x-mock-scenario': String(scenario) }, token: 'tok-x' }))
    expect(res.body.code).toBe(scenario)
    expect(res.body.data).toHaveProperty(key)
  })
})

describe('权限元数据（1.6，按角色下发）', () => {
  it('总部管理员：ALL 范围 + 系统配置路由 + 建档按钮', () => {
    const token = loginInternal('admin')
    const res = handleMockRequest(req('get', '/auth/permissions', { token }))
    const p = data<{ routes: { name: string }[]; buttons: string[]; data_scope: { type: string } }>(res)
    expect(p.data_scope.type).toBe('ALL')
    expect(p.routes.map((r) => r.name)).toContain('account-manage')
    expect(p.buttons).toContain('store:create')
  })

  it('店长：仅本店范围 + 无建档按钮 + 无系统配置路由', () => {
    const token = loginInternal('store')
    const res = handleMockRequest(req('get', '/auth/permissions', { token }))
    const p = data<{ routes: { name: string }[]; buttons: string[]; data_scope: { type: string; org_ids: string[] } }>(res)
    expect(p.data_scope).toEqual({ type: 'STORE', org_ids: ['S1001'], description: expect.any(String) })
    expect(p.routes.map((r) => r.name)).not.toContain('account-manage')
    expect(p.buttons).not.toContain('store:create')
  })

  it('外部账号：无工作台路由，敏感字段 HIDDEN', () => {
    const token = loginExternal()
    const res = handleMockRequest(req('get', '/auth/permissions', { token }))
    const p = data<{ routes: { name: string }[]; field_permissions: Record<string, string> }>(res)
    expect(p.routes.map((r) => r.name)).not.toContain('dashboard')
    expect(p.field_permissions['manager_phone']).toBe('HIDDEN')
  })
})

describe('数据范围与脱敏', () => {
  it('总部：全部 36 店 + 手机号明文；城市公司：仅上海 + 手机号 ***', () => {
    const admin = handleMockRequest(req('get', '/stores', { token: loginInternal('admin') }))
    const adminData = data<{ total: number; list: { manager_phone: string }[]; data_scope: { type: string } }>(admin)
    expect(adminData.data_scope.type).toBe('ALL')
    expect(adminData.total).toBeGreaterThanOrEqual(36)
    expect(adminData.list[0]!.manager_phone).not.toBe('***')

    const city = handleMockRequest(req('get', '/stores', { token: loginInternal('city') }))
    const cityData = data<{ total: number; list: { code: string; manager_phone: string }[] }>(city)
    expect(cityData.total).toBeLessThan(adminData.total)
    expect(cityData.total).toBeGreaterThan(0)
    expect(cityData.list.every((s) => s.code.startsWith('S10'))).toBe(true)
    expect(cityData.list[0]!.manager_phone).toBe('***')
  })

  it('店长越权查看他店详情 → 40302；不存在门店 → 40401', () => {
    const token = loginInternal('store')
    expect(code(handleMockRequest(req('get', '/stores/S1002', { token })))).toBe(40302)
    expect(code(handleMockRequest(req('get', '/stores/S9999', { token: loginInternal('admin') })))).toBe(40401)
  })

  it('列表筛选与分页（page/size 生效、list 排序稳定）', () => {
    const token = loginInternal('admin')
    const res = handleMockRequest(req('get', '/stores?page=2&size=10&status=OPEN', { token }))
    const d = data<{ total: number; page: number; size: number; list: unknown[] }>(res)
    expect(d.page).toBe(2)
    expect(d.size).toBe(10)
    expect(d.list.length).toBeLessThanOrEqual(10)
    expect(d.total).toBeGreaterThan(0)
  })
})

describe('状态机（PRD 4.5 十二条边）', () => {
  it('status-options 返回合法目标与路由', () => {
    const token = loginInternal('admin')
    const res = handleMockRequest(req('get', '/stores/S1001/status-options', { token }))
    const d = data<{ current_status: string; targets: { to_status: string; route: string }[] }>(res)
    expect(d.current_status).toBe('OPEN')
    const targets = d.targets.map((t) => t.to_status)
    expect(targets).toEqual(expect.arrayContaining(['RENOVATING', 'SUSPENDED', 'CLOSING']))
    expect(targets).not.toContain('TERMINATED')
  })

  it('流转缺必填 → 40001 逐字段标红', () => {
    const token = loginInternal('admin')
    const res = handleMockRequest(req('post', '/stores/S1001/status-transitions', { body: {}, token }))
    const fe = data<{ field_errors: { field: string }[] }>(res).field_errors
    expect(fe.map((f) => f.field).sort()).toEqual(['effective_date', 'reason', 'to_status'])
  })

  it('非法流转边 → 40906 附 allowed_targets', () => {
    // S1012 为 PREPARING（i%12==0 带证照缺失标记），PREPARING 仅允许 → PENDING_OPEN
    const token = loginInternal('admin')
    const res = handleMockRequest(req('post', '/stores/S1012/status-transitions', {
      body: { to_status: 'OPEN', reason: '测试', effective_date: '2026-12-04' },
      token,
    }))
    expect(code(res)).toBe(40906)
    expect(data<{ allowed_targets: string[] }>(res).allowed_targets).toEqual(['PENDING_OPEN'])
  })

  it('合法直改流转成功且版本递增（PREPARING→PENDING_OPEN）', () => {
    const token = loginInternal('admin')
    const before = data<{ version: number }>(handleMockRequest(req('get', '/stores/S1012', { token }))).version
    const res = handleMockRequest(req('post', '/stores/S1012/status-transitions', {
      body: { to_status: 'PENDING_OPEN', reason: '测试流转', effective_date: '2026-12-04' },
      token,
    }))
    expect(code(res)).toBe(0)
    expect(data<{ from_status: string; route: string; version: number }>(res)).toMatchObject({
      from_status: 'PREPARING',
      route: 'DIRECT',
      version: before + 1,
    })
  })
})

describe('并发版本控制与只读保护', () => {
  it('base_version 过期 → 40905 附 current_version', () => {
    const token = loginInternal('admin')
    const current = data<{ version: number }>(handleMockRequest(req('get', '/stores/S1001', { token }))).version
    const res = handleMockRequest(req('patch', '/stores/S1001', { body: { base_version: current - 1, manager_name: '并发测试' }, token }))
    expect(code(res)).toBe(40905)
    expect(data<{ current_version: number }>(res).current_version).toBe(current)
  })

  it('已关闭门店只读 → 40305（S1007 为演示 CLOSED 店）', () => {
    const token = loginInternal('admin')
    expect(code(handleMockRequest(req('patch', '/stores/S1007', { body: { base_version: 1, manager_name: 'X' }, token })))).toBe(40305)
  })

  it('携带正确 base_version 直改成功并返回新版本', () => {
    const token = loginInternal('admin')
    const current = data<{ version: number }>(handleMockRequest(req('get', '/stores/S1001', { token }))).version
    const res = handleMockRequest(req('patch', '/stores/S1001', { body: { base_version: current, customer_segment: '商务' }, token }))
    expect(code(res)).toBe(0)
    expect(data<{ version: number }>(res).version).toBe(current + 1)
  })
})

describe('建档查重（AC-02）', () => {
  // S1001 真实演示数据：徐汇区 + XJ 品牌 + 73 客房（地址+品牌+客房数 三元组命中）
  const dupBody = {
    name: '全新门店A',
    brand_code: 'XJ',
    business_mode: 'DIRECT',
    region_org_id: 'org-r01',
    city_org_id: 'org-c01',
    management_company: '测试管理公司',
    address: '上海市徐汇区示例路1号',
    room_count: 73,
  }

  it('地址+品牌+客房数命中 → 40917 附 similar_stores；确认后可建档', () => {
    const token = loginInternal('admin')
    const res = handleMockRequest(req('post', '/stores', { body: { ...dupBody }, token }))
    expect(code(res)).toBe(40917)
    const similar = data<{ similar_stores: { code: string; similarity: number }[] }>(res).similar_stores
    expect(similar[0]!.code).toBe('S1001')

    const confirmRes = handleMockRequest(req('post', '/stores', { body: { ...dupBody, duplicate_confirmed: true }, token }))
    expect(code(confirmRes)).toBe(0)
    expect(data<{ status: string; version: number }>(confirmRes)).toMatchObject({ status: 'PREPARING', version: 1 })
  })

  it('必填缺失 → 40001 逐字段；重名 → 40901', () => {
    const token = loginInternal('admin')
    const res = handleMockRequest(req('post', '/stores', { body: {}, token }))
    expect(data<{ field_errors: unknown[] }>(res).field_errors.length).toBeGreaterThanOrEqual(7)
    const dupRes = handleMockRequest(req('post', '/stores', {
      body: { name: '上海101号店', brand_code: 'XJ', business_mode: 'DIRECT', region_org_id: 'org-r01', city_org_id: 'org-c01', management_company: 'X', address: '唯一地址X' },
      token,
    }))
    expect(code(dupRes)).toBe(40901)
  })
})
