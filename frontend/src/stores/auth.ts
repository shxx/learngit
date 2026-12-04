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
} from '@/api/endpoints.gen'
import type { DataScope, UserInfo } from '@/api/types.gen'

export interface PermissionMetadata {
  routes: { path: string; name: string; permission: string }[]
  buttons: string[]
  data_scope: DataScope & { description?: string }
  field_permissions: Record<string, 'FULL' | 'MASKED' | 'HIDDEN'>
  roles: string[]
}

type LoginDomain = 'internal' | 'external'

interface StoredSession {
  token: string
  domain: LoginDomain
  user: UserInfo & { account?: string; store_code?: string }
  expiresAt: number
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

    async ensurePermissions() {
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
