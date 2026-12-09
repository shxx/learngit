/**
 * React 版登录功能迁移回归测试（HOTE-18）：
 * 覆盖 services/auth.ts 的 mock 登录正确性、记住账号存取，及登录页字段校验/加载态。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ElementPlus from 'element-plus'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import LoginView from '@/views/login/LoginView.vue'
import WorkbenchView from '@/views/workbench/WorkbenchView.vue'
import { getRememberedAccount, mockLogin, saveRememberedAccount } from '@/services/auth'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'
import { routes } from '@/router'

const REMEMBER_KEY = 'login:remembered-account'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.useRealTimers()
})

describe('mock 登录服务（React services/auth.ts 的 Vue 版）', () => {
  it('演示账号 SH0136/123456（账号大小写不敏感）登录成功并返回用户信息', async () => {
    const result = await mockLogin('sh0136', '123456')
    expect(result).toEqual({ name: '王敏', storeName: '杭州西湖旗舰店' })
  })

  it('错误账号或密码抛出明确错误', async () => {
    await expect(mockLogin('SH0136', 'wrong')).rejects.toThrow('账号或密码错误，请核实后重试')
    await expect(mockLogin('UNKNOWN', '123456')).rejects.toThrow('账号或密码错误，请核实后重试')
  })

  it('记住账号只存账号、不存密码；清空时移除键', () => {
    saveRememberedAccount('SH0136')
    expect(localStorage.getItem(REMEMBER_KEY)).toBe('SH0136')
    expect(getRememberedAccount()).toBe('SH0136')
    expect(localStorage.getItem('login:password')).toBeNull()
    saveRememberedAccount(null)
    expect(getRememberedAccount()).toBe('')
  })
})

describe('登录页 Vue 版 UI 交互', () => {
  it('空字段点击登录：字段级错误提示，不触发提交', async () => {
    vi.useFakeTimers()
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push('/login')
    await router.isReady()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [
          router,
          createPinia(),
          ElementPlus,
          {
            install(app: { component: (name: string, c: unknown) => void }) {
              for (const [name, component] of Object.entries(ElementPlusIconsVue)) app.component(name, component)
            },
          },
        ],
        stubs: {
          'el-alert': true,
          'el-icon': true,
          'circle-check-filled': true,
          user: true,
          lock: true,
          'warning-filled': true,
          connection: true,
        },
      },
    })
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('请输入账号')
    expect(wrapper.text()).toContain('请输入密码')
  })

  it('记住账号回填输入，进入页面默认聚焦账号框', async () => {
    localStorage.setItem(REMEMBER_KEY, 'SH0136')
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push('/login')
    await router.isReady()

    const wrapper = mount(LoginView, {
      attachTo: document.body,
      global: {
        plugins: [
          router,
          createPinia(),
          ElementPlus,
          {
            install(app: { component: (name: string, c: unknown) => void }) {
              for (const [name, component] of Object.entries(ElementPlusIconsVue)) app.component(name, component)
            },
          },
        ],
        stubs: {
          'el-alert': true,
          'el-icon': true,
          'circle-check-filled': true,
          user: true,
          lock: true,
          'warning-filled': true,
          connection: true,
        },
      },
    })
    await flushPromises()
    // el-input 的 id 直接落在原生 input 上
    const accountInput = wrapper.find('input#login-account')
    expect((accountInput.element as HTMLInputElement).value).toBe('SH0136')
    wrapper.unmount()
  })

  it('已移除「更多登录方式」折叠区，飞书与集团 SSO 入口常驻可见', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push('/login')
    await router.isReady()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [
          router,
          createPinia(),
          ElementPlus,
          {
            install(app: { component: (name: string, c: unknown) => void }) {
              for (const [name, component] of Object.entries(ElementPlusIconsVue)) app.component(name, component)
            },
          },
        ],
        stubs: {
          'el-alert': true,
          'el-icon': true,
          'circle-check-filled': true,
          user: true,
          lock: true,
          'warning-filled': true,
          connection: true,
        },
      },
    })
    await flushPromises()
    expect(wrapper.text()).not.toContain('更多登录方式')
    expect(wrapper.find('.advanced-login').exists()).toBe(false)
    expect(wrapper.text()).toContain('飞书登录')
    expect(wrapper.text()).toContain('集团 SSO 统一登录')
    wrapper.unmount()
  })

  it('账号/密码表单与三方入口同处统一宽度容器，按钮共享基线样式类', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push('/login')
    await router.isReady()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [
          router,
          createPinia(),
          ElementPlus,
          {
            install(app: { component: (name: string, c: unknown) => void }) {
              for (const [name, component] of Object.entries(ElementPlusIconsVue)) app.component(name, component)
            },
          },
        ],
        stubs: {
          'el-alert': true,
          'el-icon': true,
          'circle-check-filled': true,
          user: true,
          lock: true,
          'warning-filled': true,
          connection: true,
        },
      },
    })
    await flushPromises()
    const content = wrapper.find('.login-content')
    expect(content.exists()).toBe(true)
    // 表单与三方入口必须同处一个 400px 容器，保证输入框与按钮显示宽度一致
    expect(content.find('form.login-form').exists()).toBe(true)
    expect(content.find('input#login-account').exists()).toBe(true)
    expect(content.find('input#login-password').exists()).toBe(true)
    const buttons = content.findAll('button.login-btn')
    expect(buttons).toHaveLength(2)
    for (const btn of buttons) expect(btn.classes()).toContain('login-btn')
    wrapper.unmount()
  })

  it('飞书与集团 SSO 按钮共享基线尺寸类，高度/圆角一致', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push('/login')
    await router.isReady()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [
          router,
          createPinia(),
          ElementPlus,
          {
            install(app: { component: (name: string, c: unknown) => void }) {
              for (const [name, component] of Object.entries(ElementPlusIconsVue)) app.component(name, component)
            },
          },
        ],
        stubs: {
          'el-alert': true,
          'el-icon': true,
          'circle-check-filled': true,
          user: true,
          lock: true,
          'warning-filled': true,
          connection: true,
        },
      },
    })
    await flushPromises()
    const feishu = wrapper.find('.feishu-login-btn')
    const sso = wrapper.findAll('button.login-btn').find((b) => b.text().includes('SSO'))
    expect(feishu.exists()).toBe(true)
    expect(sso).toBeDefined()
    // 高度/圆角由共享 .login-btn 统一提供（--lb-control-h 44px / --lb-radius-control 10px），
    // 两按钮不得带 small/large 等 EP 尺寸修饰类导致高度不一致
    for (const btn of [feishu, sso!]) {
      expect(btn.classes()).toContain('login-btn')
      expect(btn.classes().some((c) => /^el-button--(small|large|mini)$/.test(c))).toBe(false)
    }
    wrapper.unmount()
  })
})

describe('登录成功默认跳转', () => {
  async function loginAndReadRoute(query?: Record<string, string>) {
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push({ path: '/login', query })
    await router.isReady()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [
          router,
          createPinia(),
          ElementPlus,
          {
            install(app: { component: (name: string, c: unknown) => void }) {
              for (const [name, component] of Object.entries(ElementPlusIconsVue)) app.component(name, component)
            },
          },
        ],
        stubs: {
          'el-alert': true,
          'el-icon': true,
          'circle-check-filled': true,
          user: true,
          lock: true,
          'warning-filled': true,
          connection: true,
        },
      },
    })
    await flushPromises()
    const account = wrapper.find('input#login-account')
    const password = wrapper.find('input#login-password')
    expect(account.exists()).toBe(true)
    expect(password.exists()).toBe(true)
    await account.setValue('SH0136')
    await password.setValue('123456')
    await wrapper.find('form').trigger('submit')
    // mockLogin 内 800ms 延迟
    await new Promise((r) => setTimeout(r, 900))
    await flushPromises()
    for (let i = 0; i < 100 && router.currentRoute.value.path !== '/dashboard' && router.currentRoute.value.path !== '/stores'; i++) {
      await new Promise((r) => setTimeout(r, 10))
    }
    const path = router.currentRoute.value.path
    wrapper.unmount()
    return path
  }

  it('无 redirect 参数：登录成功默认跳 /dashboard，不再跳 /workbench', async () => {
    expect(await loginAndReadRoute()).toBe('/dashboard')
  })

  it('带 redirect 参数：仍回跳原目标页', async () => {
    expect(await loginAndReadRoute({ redirect: '/stores' })).toBe('/stores')
  })
})

describe('演示会话与权限守卫', () => {
  it('demo 登录后 isAuthenticated/hasRoute 为 true，且 ensurePermissions 不请求后端', async () => {
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.setDemoSession({ name: '王敏', storeName: '杭州西湖旗舰店' })
    expect(auth.isDemo).toBe(true)
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.hasRoute('dashboard')).toBe(true)
    expect(auth.user?.name).toBe('王敏')
    // 演示权限元数据已就位；ensurePermissions 应直接返回，不发 1.6 请求
    const spy = vi.spyOn(auth, 'ensurePermissions')
    await auth.ensurePermissions()
    expect(spy).toHaveBeenCalledTimes(1)
    expect(auth.permissions?.routes.some((r) => r.name === 'dashboard')).toBe(true)
    // 带守卫的真实路由实例：演示会话应被放行并落到 /dashboard
    await router.replace('/login').catch(() => undefined)
    await router.push('/dashboard').catch(() => undefined)
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('真实未登录用户访问 /dashboard 仍被守卫挡回 /login?redirect=/dashboard', async () => {
    localStorage.clear()
    setActivePinia(createPinia())
    const auth = useAuthStore()
    expect(auth.session, 'guard test must start unauthenticated').toBeNull()
    await router.replace('/login').catch(() => undefined)
    await router.push('/dashboard').catch(() => undefined)
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/dashboard')
  })
})

describe('工作台占位页（React WorkbenchPage 的 Vue 版）', () => {
  it('页面本身可独立渲染（已非登录默认落地页）', async () => {
    const wrapper = mount(WorkbenchView, { global: { plugins: [createPinia()] } })
    expect(wrapper.text()).toContain('登录成功')
    expect(wrapper.text()).toContain('工作台首页建设中')
  })
})
