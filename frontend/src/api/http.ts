/**
 * HTTP 基座：axios 实例 + 统一 request + 逐码段错误处理（契约《接口鉴权与通用错误码规范 v1.0》§3.3）。
 *
 * 处置矩阵（前端行为）：
 * - 40101/40103/40106（含无信封裸 HTTP 401）→ 清本地会话并自动跳转登录页（携带回跳地址）
 * - 40104            → 停留 MFA 页提示重新输入（错误抛给页面渲染）
 * - 40301/40302/40306 → 提示无权限，不重试；40302 不暴露目标资源信息
 * - 40303/40304/40305 → 展示 message 原文；页面依据错误码禁用对应操作按钮
 * - 40001            → 按 data.field_errors 逐字段标红定位（页面消费）
 * - 40002/40401/40901~40914/40916 → 全局 toast message 原文，错误抛给页面补充处理
 * - 40905            → 提示「数据已变更，请刷新后重试」并引导刷新
 * - 40906/40907/40913/40917 → 抛给页面按 data 附加结构渲染
 * - 42901            → 读 Retry-After 退避重试（最多 2 次），仍失败则提示
 * - 50301            → 跳登录页 SSO 故障态，仅提供本地账号+MFA 入口，不提供绕过
 * - 网络异常/超时/未知错误 → 统一 toast，抛 ApiError(networkError=true)
 *
 * 契约横切：Bearer token 注入；写接口自动携带 Idempotency-Key（UUID，24h 去重 COM-09），
 * 429 重试复用同一幂等键；敏感字段脱敏以后端返回为准，前端不做二次还原（WBS FE 全局约束 2）。
 */
import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { ElMessage } from 'element-plus'
import { endpoints, type EndpointDef } from './endpoints.gen'
import { ApiError, type ApiEnvelope } from './types'
import { ERROR_CODES } from './error-codes'
import { useAuthStore } from '@/stores/auth'
import { newIdempotencyKey, newTraceId } from '@/utils/ids'
// http 层在组件上下文之外发起跳转，直接用路由实例（仅运行期调用，无循环依赖风险）
import router from '@/router'

const BASE_ADMIN = import.meta.env.VITE_ADMIN_BASE || '/api/admin'
const BASE_OPEN = import.meta.env.VITE_OPEN_BASE || '/open-api'
const TIMEOUT_MS = 15000
const RATE_LIMIT_MAX_RETRY = 2

export interface RequestOptions {
  id: string
  path?: Record<string, string | number>
  query?: Record<string, unknown>
  body?: unknown
  /** 覆盖信封以外的请求头（如附件下载签名场景） */
  headers?: Record<string, string>
  /**
   * 跳过全局逐码段处置（handleSegment）与非 2xx 401 自动「清会话 + 跳登录页」。
   * 仅用于回调页自行按错误码就地展示提示条的场景（HOTE-14 飞书回调）：
   * 契约 40103/40107/40108/50301 等以非 2xx 承载，若走全局逻辑会被 disposeAuthExpired
   * / sso-down 段吞掉，回调页拿不到原始错误码。设为 true 时非 2xx 由本层直接解析信封、
   * 抛出携带真实 code 的 ApiError，交由调用方完整掌控展示。
   */
  skipGlobalHandling?: boolean
}

export const http: AxiosInstance = axios.create({ timeout: TIMEOUT_MS })

// ---- 请求拦截：注入 Bearer token；写接口注入幂等键（重试时复用 config 上已生成的键） ----
http.interceptors.request.use((config) => {
  const auth = useAuthStore()
  const ep = endpointByPath(config)
  const def = ep ?? undefined
  const authType = def?.auth ?? 'internal'
  if (authType !== 'none' && authType !== 'hmac' && authType !== 'webhook' && auth.token) {
    config.headers.set('Authorization', `Bearer ${auth.token}`)
  }
  if (config.method && ['post', 'put', 'patch'].includes(config.method) && !config.headers.get('Idempotency-Key')) {
    config.headers.set('Idempotency-Key', (config as unknown as { idemKey?: string }).idemKey ?? newIdempotencyKey())
  }
  return config
})

function endpointByPath(config: AxiosRequestConfig): EndpointDef | null {
  const id = (config as unknown as { endpointId?: string }).endpointId
  return id ? (endpoints[id] ?? null) : null
}

// ---- 响应拦截：HTTP 层归一（网络异常/超时 → ApiError），信封逻辑在 request 内处理 ----
http.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status
    const traceId = error?.response?.data?.trace_id
    const serverMessage = error?.response?.data?.message as string | undefined
    // 契约错误以非 2xx HTTP 状态承载时，透传信封码供处置层区分（如 40101/40103）
    const envelopeCode = typeof error?.response?.data?.code === 'number' ? (error.response.data.code as number) : undefined
    if (error.code === 'ECONNABORTED') {
      notifyOnce(`net-${Date.now() % 10000}`, '请求超时，请检查网络后重试', 'error')
      return Promise.reject(new ApiError({ code: -1, message: '请求超时，请检查网络后重试', networkError: true, httpStatus: undefined, traceId }))
    }
    if (!status) {
      notifyOnce(`net-${Date.now() % 10000}`, '网络异常，请检查网络后重试', 'error')
      return Promise.reject(new ApiError({ code: -1, message: '网络异常，请检查网络后重试', networkError: true, traceId }))
    }
    return Promise.reject(
      new ApiError({
        code: -status,
        message: serverMessage || `服务异常（HTTP ${status}），请稍后重试`,
        networkError: true,
        httpStatus: status,
        traceId,
        envelopeCode,
      }),
    )
  },
)

// ---- 全局 toast 去重（同一内容 2s 内不重复弹） ----
const toastAt = new Map<string, number>()
function notifyOnce(key: string, message: string, type: 'error' | 'warning' | 'info' | 'success' = 'error') {
  const now = Date.now()
  const last = toastAt.get(key) ?? 0
  if (now - last < 2000) return
  toastAt.set(key, now)
  ElMessage({ message, type, duration: type === 'error' ? 4000 : 3000, grouping: false })
}

/** 登录态失效自动跳登录页：携带当前地址供重新登录后回跳；已在登录页时不重复跳转 */
function redirectToLogin() {
  const current = router.currentRoute.value
  if (current.name === 'login') return
  // 初始导航未完成时（启动期权限拉取即 401）currentRoute 仍是 START，改用地址栏真实位置
  const redirect = current.name ? current.fullPath : `${window.location.pathname}${window.location.search}`
  void router.push({ name: 'login', query: { redirect } })
}

/** 登录态失效统一处置（信封码与裸 401 共用）：清 hsl.session → 提示 → 跳登录页 */
function disposeAuthExpired(reason: 'expired' | 'frozen', toastKey: string, message: string) {
  const auth = useAuthStore()
  auth.forceLogout(reason)
  notifyOnce(toastKey, message, 'error')
  redirectToLogin()
}

// ---- 逐码段错误处理（规范 §3.3）。返回 true 表示已做全局处置 ----
async function handleSegment(
  err: ApiError,
  _def: EndpointDef | null,
  config: AxiosRequestConfig,
  raw: AxiosResponse | null,
): Promise<boolean> {
  const auth = useAuthStore()
  const defErr = ERROR_CODES[err.code]
  const segment = defErr?.segment
  switch (segment) {
    case 'auth-expired': {
      // 40101/40103/40106：清本地会话并自动跳转登录页（携带回跳地址与失效原因）
      disposeAuthExpired(err.code === 40103 ? 'frozen' : 'expired', `auth-${err.code}`, defErr.message)
      return true
    }
    case 'mfa':
      // 40104：停留 MFA 页重新输入，不做全局跳转
      return false
    case 'forbidden':
      notifyOnce(`403-${err.code}`, err.message || defErr.message, 'warning')
      return false
    case 'op-denied':
      // 40303/40304/40305：展示原文，页面禁用对应操作按钮
      notifyOnce(`403-${err.code}`, err.message || defErr.message, 'warning')
      return false
    case 'field-errors':
      // 40001：由页面按 field_errors 标红，不弹全局 toast
      return false
    case 'template':
      notifyOnce('40002', err.message || defErr.message, 'warning')
      return false
    case 'not-found':
      notifyOnce('40401', err.message || defErr.message, 'warning')
      return false
    case 'version-conflict': {
      notifyOnce('40905', '数据已变更，请刷新后重试', 'warning')
      // 引导刷新（不强制自动刷新，避免打断用户输入）
      ElMessage({ message: '点击页面刷新按钮获取最新数据', type: 'info', duration: 3000 })
      return false
    }
    case 'conflict-toast':
      notifyOnce(`409-${err.code}`, err.message || defErr.message, 'warning')
      return false
    case 'conflict-data':
      // 40902/40904/40906/40907/40911/40913/40917：由页面按 data 附加结构渲染
      return false
    case 'rate-limit': {
      // 42901：读 Retry-After 退避重试（最多 RATE_LIMIT_MAX_RETRY 次）
      const retryAfter = Number(raw?.headers?.['retry-after'] ?? 1)
      const delaySec = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 30) : 1
      const attempt = (config as unknown as { rateLimitRetry?: number }).rateLimitRetry ?? 0
      if (attempt < RATE_LIMIT_MAX_RETRY) {
        ;(config as unknown as { rateLimitRetry?: number }).rateLimitRetry = attempt + 1
        await new Promise((r) => setTimeout(r, delaySec * 1000))
        // 复用同一幂等键重试（24h 窗口内同键返回首次结果）
        return false // 触发上层重试循环
      }
      notifyOnce('42901', defErr.message, 'warning')
      return false
    }
    case 'sso-down':
      // 50301：跳登录页 SSO 故障态（仅本地账号+MFA 兜底入口）
      auth.forceLogout('sso-down')
      notifyOnce('50301', err.message || defErr.message, 'warning')
      redirectToLogin()
      return true
    default:
      // 未登记错误码 / 5xx：统一兜底提示
      notifyOnce(`other-${err.code}`, err.message || '系统繁忙，请稍后重试', 'error')
      return false
  }
}

/**
 * 统一请求入口：按端点 ID 调用，成功返回 data（code=0），失败按码段处置后抛 ApiError。
 */
export async function request<T>(opts: RequestOptions): Promise<T> {
  const def = endpoints[opts.id]
  if (!def) throw new ApiError({ code: -2, message: `未知接口端点：${opts.id}` })
  const url = buildUrl(def, opts.path)
  const config: AxiosRequestConfig = {
    method: def.method as AxiosRequestConfig['method'],
    url,
    params: opts.query,
    data: opts.body,
    headers: opts.headers,
    // 回调页自处置场景：让非 2xx 也走成功分支，由本层解析信封并抛真实 code 的 ApiError，
    // 从而绕开「401 自动清会话 + 跳登录页」全局逻辑，避免吞掉回调页需就地展示的错误码。
    validateStatus: opts.skipGlobalHandling ? () => true : undefined,
  }
  ;(config as unknown as { endpointId: string }).endpointId = opts.id
  ;(config as unknown as { idemKey?: string }).idemKey = newIdempotencyKey()

  // 42901 退避重试循环
  for (;;) {
    let res: AxiosResponse<ApiEnvelope<T>> | null = null
    let err: ApiError | null = null
    try {
      res = await http.request<ApiEnvelope<T>>(config)
    } catch (e) {
      err = e instanceof ApiError ? e : new ApiError({ code: -1, message: '网络异常，请检查网络后重试', networkError: true })
    }

    if (err) {
      // HTTP 401（契约 40101/40103/40106 以非 2xx 承载，或网关层裸 401）：登录态失效统一处置
      // 回调页自处置场景跳过，避免 disposeAuthExpired 吞掉需就地展示的错误码
      if (err.httpStatus === 401 && !opts.skipGlobalHandling) {
        const env = err.envelopeCode
        const def = env ? ERROR_CODES[env] : undefined
        disposeAuthExpired(env === 40103 ? 'frozen' : 'expired', `auth-${env ?? 'raw401'}`, def?.message ?? ERROR_CODES[40101].message)
      }
      // 网络层错误（无信封）：非限流码，直接抛出
      throw err
    }

    const body = res!.data
    const traceId = body?.trace_id

    if (!body || typeof body.code !== 'number') {
      notifyOnce('bad-envelope', '响应格式异常，请稍后重试', 'error')
      throw new ApiError({ code: -3, message: '响应格式异常', httpStatus: res!.status, traceId })
    }

    if (body.code === 0) return (body.data ?? ({} as T)) as T

    const apiErr = new ApiError({
      code: body.code,
      message: body.message || ERROR_CODES[body.code]?.message || '操作失败',
      data: body.data,
      httpStatus: res!.status,
      traceId,
    })
    // 回调页自处置：不跑全局逐码段（尤其 40103 的 auth-expired / 50301 的 sso-down 会清会话跳转），
    // 直接把携带真实 code 的 ApiError 抛给调用方，由回调页按设计稿 4 类文案就地展示。
    if (opts.skipGlobalHandling) throw apiErr
    const handled = await handleSegment(apiErr, def, config, res!)
    if (handled) throw apiErr
    // rate-limit 段返回 false 表示需要重试
    if (ERROR_CODES[body.code]?.segment === 'rate-limit') {
      const attempt = (config as unknown as { rateLimitRetry?: number }).rateLimitRetry ?? 0
      if (attempt > 0 && attempt <= RATE_LIMIT_MAX_RETRY) continue
    }
    throw apiErr
  }
}

function buildUrl(def: EndpointDef, pathParams?: Record<string, string | number>): string {
  let path = def.path
  if (pathParams) {
    for (const [k, v] of Object.entries(pathParams)) {
      path = path.replace(new RegExp(`\\{${k}\\}`, 'g'), encodeURIComponent(String(v)))
    }
  }
  // open-api 端点（HMAC 通道）走独立前缀；admin 契约路径已含 /api/admin/v1 前缀
  if (def.path.startsWith('/api/admin')) return path
  if (def.path.startsWith('/open-api')) return path
  if (def.auth === 'hmac' || def.auth === 'webhook') return `${BASE_OPEN}${path}`
  return `${BASE_ADMIN}${path}`
}

/** 供日志/监控使用的 trace 上报占位（前端不阻塞主流程） */
export function reportTrace(traceId?: string) {
  if (traceId && import.meta.env.DEV) console.debug('[trace]', traceId)
  void newTraceId
}
