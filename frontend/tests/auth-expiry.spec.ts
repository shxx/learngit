/**
 * 登录态失效处置回归测试（HOTE-4 评审反馈）：
 * 契约 40101/40103/40106 以非 2xx HTTP 状态承载（Mock 与真实网关一致），经响应拦截器
 * 归一为网络型 ApiError 后，仍必须清空本地 hsl.session 并自动跳转登录页（携带回跳地址）；
 * 信封 40101 若以 HTTP 200 承载，走 handleSegment 兜底路径同样处置。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { http, request } from '@/api/http'
import { ApiError } from '@/api/types'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'

/** 模拟响应拦截器的产物：非 2xx + 信封码透传 */
function err401(envelopeCode?: number, message = '登录已失效，请重新登录') {
  return new ApiError({ code: -401, message, networkError: true, httpStatus: 401, envelopeCode })
}

beforeEach(() => {
  // vue-router 的 finalizeNavigation 读取裸全局 history.state（浏览器行为）；vitest jsdom 未暴露该全局
  vi.stubGlobal('history', window.history)
  setActivePinia(createPinia())
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

/** 等待路由到达目标（跳转含懒加载组件 chunk，flushPromises 的微任务冲刷不够） */
async function waitForRoute(name: string) {
  for (let i = 0; i < 100 && router.currentRoute.value.name !== name; i++) {
    await new Promise((r) => setTimeout(r, 10))
  }
}

describe('登录态失效自动跳登录页', () => {
  it('HTTP 401 + 信封 40101：清 hsl.session，跳 /login?redirect=当前页', async () => {
    const auth = useAuthStore()
    auth.setSession({ token: 'tok', domain: 'internal', user: {}, ttlSec: 3600 })
    expect(localStorage.getItem('hsl.session')).toBeTruthy()
    await router.push('/403')

    vi.spyOn(http, 'request').mockRejectedValue(err401(40101))
    await expect(request({ id: 'listAuditLogs' })).rejects.toBeInstanceOf(ApiError)
    await flushPromises()
    await waitForRoute('login')

    expect(auth.session).toBeNull()
    expect(auth.logoutReason).toBe('expired')
    expect(localStorage.getItem('hsl.session')).toBeNull()
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/403')
  })

  it('HTTP 401 + 信封 40103：原因记为 frozen（供登录页横幅文案）', async () => {
    const auth = useAuthStore()
    auth.setSession({ token: 'tok', domain: 'internal', user: {}, ttlSec: 3600 })
    await router.push('/403')

    vi.spyOn(http, 'request').mockRejectedValue(err401(40103, '账号已停用，请联系管理员'))
    await expect(request({ id: 'listAuditLogs' })).rejects.toBeInstanceOf(ApiError)
    await flushPromises()
    await waitForRoute('login')

    expect(auth.logoutReason).toBe('frozen')
    expect(localStorage.getItem('hsl.session')).toBeNull()
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('裸 HTTP 401（无信封码，网关层场景）：同样清会话并跳登录页', async () => {
    const auth = useAuthStore()
    auth.setSession({ token: 'tok', domain: 'internal', user: {}, ttlSec: 3600 })
    await router.push('/403')

    vi.spyOn(http, 'request').mockRejectedValue(err401(undefined))
    await expect(request({ id: 'listAuditLogs' })).rejects.toBeInstanceOf(ApiError)
    await flushPromises()
    await waitForRoute('login')

    expect(auth.session).toBeNull()
    expect(localStorage.getItem('hsl.session')).toBeNull()
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('信封 40101 以 HTTP 200 承载（handleSegment 兜底路径）：同样处置', async () => {
    const auth = useAuthStore()
    auth.setSession({ token: 'tok', domain: 'internal', user: {}, ttlSec: 3600 })
    await router.push('/403')

    vi.spyOn(http, 'request').mockResolvedValue({
      data: { code: 40101, message: '登录已失效，请重新登录' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {},
    } as never)
    await expect(request({ id: 'listAuditLogs' })).rejects.toBeInstanceOf(ApiError)
    await flushPromises()
    await waitForRoute('login')

    expect(localStorage.getItem('hsl.session')).toBeNull()
    expect(router.currentRoute.value.name).toBe('login')
  })
})
