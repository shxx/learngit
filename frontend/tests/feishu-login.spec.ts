/**
 * HOTE-14 飞书三方登录前端自测（Mock 契约先行，联调前不依赖后端）。
 *
 * 覆盖分层：
 *  ① 契约 Mock 引擎（handleMockRequest）：7.1 授权入口 302、7.2 回调成功 / 参数缺失 / state 重放 /
 *     各错误分支 / X-Mock-Scenario 注入；以及「授权 → 回调」整段往返。
 *  ② 反馈态映射（feishu-feedback.ts）：错误码 ↔ 设计稿 4 类文案、query 解析、优先级。
 *  ③ auth store completeFeishuCallback：读 access_token → setSession → ensurePermissions；
 *     skipGlobalHandling 使 40103/40107 等错误不被全局「清会话 + 跳登录页」吞掉。
 *  ④ 回调页组件（FeishuCallbackView）：取消授权纯前端不调后端、失败回登录页带正确 key、成功跳目标页。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, type RouteRecordRaw } from 'vue-router'
import { handleMockRequest } from '@/mock/server'
import { seedFeishuState, getSessionByToken } from '@/mock/handlers'
import { ERROR_CODES } from '@/api/error-codes'
import { http } from '@/api/http'
import { ApiError } from '@/api/types'
import { useAuthStore } from '@/stores/auth'
import {
  FEISHU_FEEDBACK,
  FEISHU_FEEDBACK_FALLBACK,
  feedbackFromQuery,
  feedbackKeyFromErrorCode,
} from '@/views/login/feishu-feedback'
import FeishuCallbackView from '@/views/login/FeishuCallbackView.vue'

const BASE = '/api/admin/v1'

function req(method: string, path: string, opts: { body?: unknown; headers?: Record<string, string> } = {}) {
  return {
    method,
    url: `${BASE}${path}`,
    body: opts.body,
    headers: opts.headers ?? {},
  }
}

function code(res: { body: { code: number } }): number {
  return res.body.code
}
function data<T>(res: { body: { data?: unknown } }): T {
  return res.body.data as T
}

/** 等待路由到达目标（懒加载/微任务冲刷） */
async function waitForRoute(router: ReturnType<typeof createRouter>, name: string) {
  for (let i = 0; i < 100 && router.currentRoute.value.name !== name; i++) {
    await new Promise((r) => setTimeout(r, 5))
  }
}

// ============================================================ ① 契约 Mock 引擎
describe('HOTE-14 契约 Mock：7.1 飞书授权入口', () => {
  it('合法 redirect_url → 302 + Location 指向前端回调页（带 mock code/state）', () => {
    const res = handleMockRequest(req('get', '/auth/feishu/authorize?redirect_url=%2Fdashboard'))
    expect(res.status).toBe(302)
    expect(res.headers?.Location).toMatch(/^\/login\/feishu\/callback\?/)
    const loc = new URL(res.headers!.Location!, 'http://mock.local')
    expect(loc.searchParams.get('code')).toBeTruthy()
    expect(loc.searchParams.get('state')).toBeTruthy()
  })

  it('redirect_url 为开放跳转（//evil）→ 40001（契约 D5 相对路径白名单）', () => {
    const res = handleMockRequest(req('get', '/auth/feishu/authorize?redirect_url=%2F%2Fevil.example'))
    expect(code(res)).toBe(40001)
    expect(res.headers?.Location).toBeUndefined()
  })

  it('缺省 redirect_url → 成功 302（后端按默认工作台处理）', () => {
    const res = handleMockRequest(req('get', '/auth/feishu/authorize'))
    expect(res.status).toBe(302)
  })
})

describe('HOTE-14 契约 Mock：7.2 飞书回调', () => {
  it('有效 state 换登录态成功：返回 access_token / user / is_new_account / redirect_url', () => {
    seedFeishuState('st-ok', '/stores')
    const res = handleMockRequest(req('post', '/auth/feishu/callback', { body: { code: 'cd-1', state: 'st-ok' } }))
    expect(code(res)).toBe(0)
    const d = data<{ access_token: string; token_type: string; user: { roles: string[] }; is_new_account: boolean; redirect_url: string }>(res)
    expect(d.access_token).toBeTruthy()
    expect(d.token_type).toBe('Bearer')
    expect(d.is_new_account).toBe(true)
    expect(d.redirect_url).toBe('/stores')
    // 契约 D1：首登默认角色 feishu_default（最小权限，仅工作台查看）
    expect(d.user.roles).toEqual(['feishu_default'])
  })

  it('签发的 token 可经 getSessionByToken 解析，且权限元数据仅含 dashboard（最小权限闭环）', () => {
    seedFeishuState('st-perm', '/dashboard')
    const res = handleMockRequest(req('post', '/auth/feishu/callback', { body: { code: 'cd-1', state: 'st-perm' } }))
    const token = data<{ access_token: string }>(res).access_token
    expect(getSessionByToken(token)?.roles).toEqual(['feishu_default'])

    const perm = handleMockRequest({
      method: 'get',
      url: `${BASE}/auth/permissions`,
      headers: { authorization: `Bearer ${token}` },
    })
    expect(code(perm)).toBe(0)
    const names = data<{ routes: { name: string }[] }>(perm).routes.map((r) => r.name)
    expect(names).toEqual(['dashboard'])
  })

  it('code/state 缺失 → 40001（回调页据此展示「授权已失效」）', () => {
    expect(code(handleMockRequest(req('post', '/auth/feishu/callback', { body: {} })))).toBe(40001)
    expect(code(handleMockRequest(req('post', '/auth/feishu/callback', { body: { code: 'cd-1' } })))).toBe(40001)
  })

  it('state 不存在 / 过期 → 40107；同一 state 二次消费（重放）→ 40107（契约 D4 原子一次性）', () => {
    expect(code(handleMockRequest(req('post', '/auth/feishu/callback', { body: { code: 'cd', state: 'st-never' } })))).toBe(40107)
    seedFeishuState('st-expired', '/dashboard', { expired: true })
    expect(code(handleMockRequest(req('post', '/auth/feishu/callback', { body: { code: 'cd', state: 'st-expired' } })))).toBe(40107)

    seedFeishuState('st-once', '/dashboard')
    const first = handleMockRequest(req('post', '/auth/feishu/callback', { body: { code: 'cd', state: 'st-once' } }))
    expect(code(first)).toBe(0)
    expect(code(handleMockRequest(req('post', '/auth/feishu/callback', { body: { code: 'cd', state: 'st-once' } })))).toBe(40107)
  })

  it.each([
    ['mock-state-invalid', 40107],
    ['mock-code-invalid', 40108],
    ['mock-frozen', 40103],
    ['mock-no-role', 40307],
    ['mock-unavailable', 50301],
    ['mock-rate-limited', 42901],
  ] as [string, number][])('state 场景 %s → 错误码 %i', (state, expected) => {
    const res = handleMockRequest(req('post', '/auth/feishu/callback', { body: { code: 'cd', state } }))
    expect(code(res)).toBe(expected)
    expect(res.status).toBe(ERROR_CODES[expected]!.http)
  })

  it('X-Mock-Scenario 可注入 3 个新增错误码（40105/40915 预留位未被动到）', () => {
    for (const c of [40107, 40108, 40307]) {
      const res = handleMockRequest(req('post', '/auth/feishu/callback', {
        body: { code: 'cd', state: 'st-any' },
        headers: { 'x-mock-scenario': String(c) },
      }))
      expect(code(res)).toBe(c)
    }
    expect(ERROR_CODES[40105]).toBeUndefined()
    expect(ERROR_CODES[40915]).toBeUndefined()
  })

  it('整段往返：授权 302 → 取 Location 的 code/state → 回调成功 → 跳回原目标', () => {
    const authorize = handleMockRequest(req('get', '/auth/feishu/authorize?redirect_url=%2Fdashboard'))
    const loc = new URL(authorize.headers!.Location!, 'http://mock.local')
    const cb = handleMockRequest(req('post', '/auth/feishu/callback', {
      body: { code: loc.searchParams.get('code'), state: loc.searchParams.get('state') },
    }))
    expect(code(cb)).toBe(0)
    expect(data<{ redirect_url: string }>(cb).redirect_url).toBe('/dashboard')
  })
})

// ============================================================ ② 反馈态映射
describe('HOTE-14 错误码 ↔ 提示条映射（门禁裁决 2 / 设计稿 4 类文案）', () => {
  it.each([
    [40107, 'invalid'],
    [40108, 'invalid'],
    [40001, 'invalid'],
    [50301, 'unavailable'],
    [42901, 'unavailable'],
    [40307, 'no_access'],
    [40103, 'frozen'],
    [-1, 'unavailable'],
    [99999, 'unavailable'],
  ] as [number, string][])('错误码 %i → %s', (c, key) => {
    expect(feedbackKeyFromErrorCode(c)).toBe(key)
  })

  it('展示文案与设计稿最终文案一致（不暴露错误码/堆栈，给出替代路径）', () => {
    expect(FEISHU_FEEDBACK.cancelled).toEqual({ type: 'info', text: '已取消飞书登录，可继续使用账号密码或重新登录' })
    expect(FEISHU_FEEDBACK.invalid).toEqual({ type: 'error', text: '飞书登录失败：授权已失效，请重新发起登录' })
    expect(FEISHU_FEEDBACK.unavailable).toEqual({ type: 'error', text: '飞书登录暂不可用，请稍后重试或使用账号密码登录' })
    expect(FEISHU_FEEDBACK.no_access).toEqual({ type: 'warning', text: '当前飞书账号无系统访问权限，请联系管理员' })
    expect(FEISHU_FEEDBACK.frozen).toEqual({ type: 'warning', text: '账号已停用，请联系管理员' })
    for (const fb of Object.values(FEISHU_FEEDBACK)) expect(fb.text).not.toMatch(/\d{5}|stack|trace/i)
  })

  it('query.feishu_error 解析：合法 key 命中、缺失/非法返回兜底或 null', () => {
    expect(feedbackFromQuery('cancelled')).toEqual(FEISHU_FEEDBACK.cancelled)
    expect(feedbackFromQuery('frozen')?.type).toBe('warning')
    expect(feedbackFromQuery(undefined)).toBeNull()
    expect(feedbackFromQuery('')).toBeNull()
    expect(feedbackFromQuery('unknown-key')).toEqual(FEISHU_FEEDBACK_FALLBACK)
  })
})

// ============================================================ ③ auth store
describe('HOTE-14 auth store：completeFeishuCallback', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })
  afterEach(() => vi.restoreAllMocks())

  it('成功：读 res.access_token → setSession → ensurePermissions，返回 redirect_url', async () => {
    const auth = useAuthStore()
    // 模拟契约响应（code=0，data 含 access_token；1.6 权限元数据同步返回）
    vi.spyOn(http, 'request')
      .mockResolvedValueOnce({ data: { code: 0, message: 'ok', data: {
        access_token: 'tok-feishu-xyz', token_type: 'Bearer', expires_in: 28800,
        user: { id: 'u1', name: '飞书用户', roles: ['feishu_default'] },
        is_new_account: true, redirect_url: '/dashboard',
      } }, status: 200, statusText: 'OK', headers: {}, config: {} } as never)
      .mockResolvedValueOnce({ data: { code: 0, message: 'ok', data: {
        routes: [{ path: '/dashboard', name: 'dashboard', permission: 'dashboard:view' }],
        buttons: [], data_scope: { type: 'STORE', org_ids: [] }, field_permissions: {}, roles: ['feishu_default'],
      } }, status: 200, statusText: 'OK', headers: {}, config: {} } as never)

    const res = await auth.completeFeishuCallback('cd', 'st')
    expect(res.redirect_url).toBe('/dashboard')
    expect(auth.token).toBe('tok-feishu-xyz')
    expect(auth.isAuthenticated).toBe(true)
    expect(JSON.parse(localStorage.getItem('hsl.session')!).token).toBe('tok-feishu-xyz')
    expect(auth.permissions?.roles).toEqual(['feishu_default'])
    expect(auth.logoutReason).toBe('')
  })

  it.each([40107, 40103, 40307, 50301])('错误码 %i：以真实 code 抛出，且不被全局清会话逻辑吞掉', async (c) => {
    const auth = useAuthStore()
    auth.setSession({ token: 'tok-pre', domain: 'internal', user: {}, ttlSec: 3600 })
    // 契约错误以非 2xx 承载；skipGlobalHandling + validateStatus 使本层直接解析信封
    vi.spyOn(http, 'request').mockResolvedValue({
      data: { code: c, message: ERROR_CODES[c]?.message ?? '操作失败' },
      status: ERROR_CODES[c]?.http ?? 400,
      statusText: 'ERR', headers: {}, config: {},
    } as never)

    await expect(auth.completeFeishuCallback('cd', 'st')).rejects.toMatchObject({ code: c })
    // 关键回归：回调错误不得触发 disposeAuthExpired（会话保留，由回调页就地展示提示条）
    expect(auth.session).not.toBeNull()
    expect(auth.logoutReason).toBe('')
  })

  it('网络异常：抛出 ApiError，回调页按「暂不可用」兜底', async () => {
    const auth = useAuthStore()
    vi.spyOn(http, 'request').mockRejectedValue(new ApiError({ code: -1, message: '网络异常', networkError: true }))
    await expect(auth.completeFeishuCallback('cd', 'st')).rejects.toMatchObject({ networkError: true })
    expect(feedbackKeyFromErrorCode(-1)).toBe('unavailable')
  })
})

// ============================================================ ④ 回调页组件
describe('HOTE-14 回调页 FeishuCallbackView', () => {
  const testRoutes: RouteRecordRaw[] = [
    { path: '/login', name: 'login', component: { template: '<div>login</div>' } },
    { path: '/login/feishu/callback', name: 'feishu-callback', component: { template: '<div>callback</div>' } },
    { path: '/dashboard', name: 'dashboard', component: { template: '<div>dashboard</div>' } },
    { path: '/stores', name: 'store-list', component: { template: '<div>stores</div>' } },
  ]

  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  /** 构造 router + pinia，并把当前地址停在回调页（带 query） */
  async function setup(query: Record<string, string>) {
    const router = createRouter({ history: createMemoryHistory(), routes: testRoutes })
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    const qs = new URLSearchParams(query).toString()
    await router.push(`/login/feishu/callback?${qs}`)
    await router.isReady()
    return { router, pinia, auth }
  }

  function mountView(router: ReturnType<typeof createRouter>, pinia: ReturnType<typeof createPinia>) {
    return mount(FeishuCallbackView, {
      global: { plugins: [router, pinia], stubs: { 'el-icon': true, Loading: true } },
    })
  }

  it('error=access_denied：纯前端不调后端，回登录页带 feishu_error=cancelled', async () => {
    const { router, pinia, auth } = await setup({ error: 'access_denied', state: 'st-x' })
    const spy = vi.spyOn(auth, 'completeFeishuCallback')
    mountView(router, pinia)
    await flushPromises()
    await waitForRoute(router, 'login')
    expect(spy).not.toHaveBeenCalled()
    expect(router.currentRoute.value.query.feishu_error).toBe('cancelled')
    expect(feedbackFromQuery('cancelled')?.type).toBe('info')
  })

  it('成功：POST 后按 res.redirect_url 跳目标页（D5 相对路径白名单）', async () => {
    const { router, pinia, auth } = await setup({ code: 'cd', state: 'st' })
    vi.spyOn(auth, 'completeFeishuCallback').mockResolvedValue({ redirect_url: '/stores' } as never)
    mountView(router, pinia)
    await flushPromises()
    await waitForRoute(router, 'store-list')
    expect(auth.completeFeishuCallback).toHaveBeenCalledWith('cd', 'st')
    expect(router.currentRoute.value.name).toBe('store-list')
  })

  it('redirect_url 为开放跳转 → 回退 /dashboard，不跳外站', async () => {
    const { router, pinia, auth } = await setup({ code: 'cd', state: 'st' })
    vi.spyOn(auth, 'completeFeishuCallback').mockResolvedValue({ redirect_url: '//evil.example' } as never)
    mountView(router, pinia)
    await flushPromises()
    await waitForRoute(router, 'dashboard')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it.each([
    [40107, 'invalid'],
    [40108, 'invalid'],
    [50301, 'unavailable'],
    [40307, 'no_access'],
    [40103, 'frozen'],
  ] as [number, string][])('回调失败 %i：回登录页带 feishu_error=%s', async (c, key) => {
    const { router, pinia, auth } = await setup({ code: 'cd', state: 'st' })
    vi.spyOn(auth, 'completeFeishuCallback').mockRejectedValue(new ApiError({ code: c, message: 'x' }))
    mountView(router, pinia)
    await flushPromises()
    await waitForRoute(router, 'login')
    expect(router.currentRoute.value.query.feishu_error).toBe(key)
  })

  it('无 code/state 且无 error：仍统一 POST（门禁裁决 1，交由后端 40001 决定）', async () => {
    const { router, pinia, auth } = await setup({})
    const spy = vi.spyOn(auth, 'completeFeishuCallback').mockRejectedValue(new ApiError({ code: 40001, message: '参数校验失败' }))
    mountView(router, pinia)
    await flushPromises()
    await waitForRoute(router, 'login')
    expect(spy).toHaveBeenCalledWith('', '')
    expect(router.currentRoute.value.query.feishu_error).toBe('invalid')
  })
})
