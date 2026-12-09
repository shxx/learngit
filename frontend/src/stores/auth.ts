/**
 * 认证与权限元数据 store（FE1-01 核心之一）。
 *
 * 契约：1.1 login / 1.2 mfa / 1.3 sso / 1.5 logout / 1.6 permissions / 1.7-1.8 外部账号。
 * 权限元数据（routes/buttons/data_scope/field_permissions/roles）由后端下发，前端只消费不硬编码
 * 角色判断（WBS FE 全局约束 3）；登录后拉取，路由守卫与 v-permission 指令统一消费。
 */
import { defineStore } from 'pinia'
import {
  login as apiLogin,
  verifyMfa as apiVerifyMfa,
  sendSmsCode as apiSendSmsCode,
  extLogin as apiExtLogin,
  logout as apiLogout,
  getPermissions as apiGetPermissions,
  feishuCallback as apiFeishuCallback,
} from '@/api/endpoints.gen'
import type { DataScope, FeishuCallbackData, UserInfo } from '@/api/types.gen'

export interface PermissionMetadata {
  routes: { path: string; name: string; permission: string }[]
  buttons: string[]
  data_scope: DataScope & { description?: string }
  field_permissions: Record<string, 'FULL' | 'MASKED' | 'HIDDEN'>
  roles: string[]
}

type LoginDomain = 'internal' | 'external' | 'demo'

interface StoredSession {
  token: string
  domain: LoginDomain
  user: UserInfo & { account?: string; store_code?: string; storeName?: string }
  expiresAt: number
  /** 演示会话标记：仅由 mock 演示账号登录产生，绝不用于真实登录通道 */
  isDemo?: boolean
}

const STORAGE_KEY = 'hsl.session'
const SESSION_TTL_FALLBACK = 8 * 3600 * 1000

function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as StoredSession
    if (!s?.token || !s.expiresAt || s.expiresAt < Date.now()) return null
    return s
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    session: loadSession(),
    /** MFA 中间态 login_token（1.1 返回，仅能调 1.2） */
    loginToken: '' as string,
    loginTokenUser: null as (UserInfo & { account?: string }) | null,
    /** 权限元数据（1.6），登录成功后拉取 */
    permissions: null as PermissionMetadata | null,
    permissionsLoading: false,
    /** 会话失效原因（供登录页展示）：expired / frozen / sso-down / manual */
    logoutReason: '' as string,
  }),

  getters: {
    token: (s) => s.session?.token ?? '',
    domain: (s) => s.session?.domain ?? null,
    user: (s) => s.session?.user ?? null,
    isAuthenticated: (s) => !!s.session?.token,
    isExternal: (s) => s.session?.domain === 'external',
    /** 演示会话（仅 mock 演示账号）：守卫据此放行最小权限，真实登录不受影响 */
    isDemo: (s) => s.session?.domain === 'demo',
    /** 服务端可见路由 name 集合（权限路由判定依据） */
    allowedRouteNames(): Set<string> {
      return new Set(this.permissions?.routes.map((r) => r.name) ?? [])
    },
    buttons(): Set<string> {
      return new Set(this.permissions?.buttons ?? [])
    },
    dataScope(): (DataScope & { description?: string }) | null {
      return this.permissions?.data_scope ?? null
    },
  },

  actions: {
    // ---- 通道①：内部账号 本地 + 强制 MFA ----
    async login(account: string, password: string) {
      const res = await apiLogin({ body: { account, password } })
      if (!res.mfa_required) throw new Error('契约异常：本地账号 mfa_required 应恒为 true')
      this.loginToken = res.login_token ?? ''
      this.loginTokenUser = res.user ?? null
      return res
    },

    async verifyMfa(mfaCode: string) {
      if (!this.loginToken) throw new Error('MFA 中间态丢失，请重新登录')
      const res = await apiVerifyMfa({ body: { login_token: this.loginToken, mfa_code: mfaCode } })
      this.setSession({ token: res.token ?? '', domain: 'internal', user: res.user ?? {}, ttlSec: res.expires_in })
      this.loginToken = ''
      await this.ensurePermissions()
      return res
    },

    // ---- 通道②：外部账号（加盟店，账号 + 短信） ----
    async sendSmsCode(account: string) {
      return apiSendSmsCode({ body: { account } })
    },

    async extLogin(account: string, smsCode: string) {
      const res = await apiExtLogin({ body: { account, sms_code: smsCode } })
      this.setSession({
        token: res.token ?? '',
        domain: 'external',
        user: { account, store_code: res.store_code },
        ttlSec: res.expires_in,
      })
      await this.ensurePermissions()
      return res
    },

    // ---- 通道①：SSO（1.3/1.4）。协议 [D-05 待确认]，前端仅承载跳转与回跳换 token ----
    ssoEntryUrl(): string {
      return `${import.meta.env.VITE_ADMIN_BASE || '/api/admin'}/v1/auth/sso/login`
    },

    async completeSsoCallback(token: string, user: UserInfo, expiresIn: number) {
      this.setSession({ token, domain: 'internal', user, ttlSec: expiresIn })
      await this.ensurePermissions()
    },

    // ---- HOTE-14 通道④：飞书 OAuth2 授权码登录 ----
    /**
     * 授权入口（7.1）：整页跳转后端 /v1/auth/feishu/authorize，由后端生成 state 并 302 到飞书授权页。
     * redirectUrl 为本店相对路径（契约 D5 白名单），随 state 落库、登录成功后原样返回。
     * 不做 XHR（302 无 JSON body）；前端不生成/校验 state（门禁裁决 1：服务端生成 + 原子一次性消费）。
     */
    feishuEntryUrl(redirectUrl?: string): string {
      const base = `${import.meta.env.VITE_ADMIN_BASE || '/api/admin'}/v1/auth/feishu/authorize`
      return redirectUrl ? `${base}?redirect_url=${encodeURIComponent(redirectUrl)}` : base
    },

    /**
     * 回调换登录态（7.2）：POST {code,state} → 读 access_token → 复用既有 setSession + ensurePermissions。
     * - 门禁裁决 3：新增接口统一读 res.access_token，不改 auth store 既有 res.token 读取路径（不影响本地登录/MFA）。
     * - 端点带 x-skip-global-handling：错误以真实 code 抛给回调页就地展示，绕开 http.ts 全局
     *   40103「清会话 + 跳登录页」与 50301「SSO 故障态」处置，避免提示条被吞掉。
     * - 成功后清 logoutReason 与旧权限元数据，确保按新账号重新拉取 1.6。
     */
    async completeFeishuCallback(code: string, state: string): Promise<FeishuCallbackData> {
      const res = await apiFeishuCallback({ body: { code, state } })
      const token = res.access_token ?? ''
      this.logoutReason = ''
      this.permissions = null
      this.setSession({
        token,
        domain: 'internal',
        user: res.user ?? {},
        ttlSec: res.expires_in,
      })
      await this.ensurePermissions()
      return res
    },

    async ensurePermissions() {
      if (this.isDemo) return // 演示会话已在 setDemoSession 写入最小权限元数据，不请求后端
      if (this.permissions || this.permissionsLoading) return
      this.permissionsLoading = true
      try {
        this.permissions = (await apiGetPermissions()) as PermissionMetadata
      } finally {
        this.permissionsLoading = false
      }
    },

    hasButton(code: string): boolean {
      return this.buttons.has(code)
    },

    hasRoute(name: string): boolean {
      return this.allowedRouteNames.has(name)
    },

    /**
     * 【演示用途，勿用于生产】mock 演示账号（SH0136/123456）专用会话。
     * 只在 LoginView 的 mockLogin 成功路径调用；不签发后端 token，不请求 1.6 权限接口。
     * 写入最小演示权限元数据，仅保证 /dashboard 可达；真实登录通道（MFA/外部/SSO/飞书）不走此路径。
     */
    setDemoSession(demo: { name: string; storeName: string; extraRouteNames?: string[] }) {
      this.logoutReason = ''
      const demoRoutes: PermissionMetadata['routes'] = [
        { path: '/dashboard', name: 'dashboard', permission: 'dashboard:view' },
      ]
      for (const name of demo.extraRouteNames ?? []) {
        const path = name === 'store-list' ? '/stores' : `/${name}`
        if (!demoRoutes.some((r) => r.name === name)) demoRoutes.push({ path, name, permission: `${name}:view` })
      }
      this.permissions = {
        routes: demoRoutes,
        buttons: [],
        data_scope: { type: 'STORE', description: `当前门店：${demo.storeName}` },
        field_permissions: {},
        roles: ['DEMO'],
      }
      this.session = {
        token: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        domain: 'demo',
        user: { name: demo.name, roles: ['DEMO'], storeName: demo.storeName },
        expiresAt: Date.now() + SESSION_TTL_FALLBACK,
        isDemo: true,
      }
      this.persist()
    },

    setSession(s: { token: string; domain: LoginDomain; user: StoredSession['user']; ttlSec?: number }) {
      this.session = {
        token: s.token,
        domain: s.domain,
        user: s.user,
        expiresAt: Date.now() + (s.ttlSec && s.ttlSec > 0 ? s.ttlSec * 1000 : SESSION_TTL_FALLBACK),
      }
      this.persist()
    },

    persist() {
      if (this.session) localStorage.setItem(STORAGE_KEY, JSON.stringify(this.session))
      else localStorage.removeItem(STORAGE_KEY)
    },

    /** 注销（1.5）：token 立即失效；本地清理并跳登录页由调用方/拦截器完成 */
    async logout() {
      try {
        await apiLogout()
      } catch {
        // 注销接口失败不阻断本地清理（token 已不可用）
      }
      this.forceLogout('manual')
    },

    /** 清本地会话（40101/40103/40106/50301 或主动注销）；权限元数据一并清空 */
    forceLogout(reason: string) {
      this.logoutReason = reason
      this.session = null
      this.loginToken = ''
      this.loginTokenUser = null
      this.permissions = null
      localStorage.removeItem(STORAGE_KEY)
    },
  },
})
