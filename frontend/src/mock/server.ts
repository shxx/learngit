/**
 * Mock 服务路由器：契约驱动（endpoints 描述符 + schema 合成兜底）。
 *
 * - method+path 精确匹配（{param} 占位符转正则）；业务端点由 handlers.ts 覆盖，其余按 schema 合成
 * - 鉴权通道校验：none / internal / external / any / hmac（三头齐全演示）/ webhook
 * - 会话校验：Bearer token 过期/伪造 → 40101；内部/外部域隔离
 * - X-Mock-Scenario 注入：值为 5 位错误码时返回对应契约错误（含 §6 data 附加结构），供 179 条
 *   自助化测试用例与前端逐码段处理联调（后续由测试同学按用例编号注入）
 * - 纯函数 handleMockRequest：便于 vitest 直接断言（无需起 dev server）
 */
import { mockEndpoints, mockSchemas, type MockEndpointDef, type SchemaNode } from './contract.gen'
import { ERROR_CODES } from '../api/error-codes'
import { builtinHandlers, getSessionByToken, type HandlerResult, type MockSession } from './handlers'
import { registerSchemasProvider, synthesize } from './synthesize'
import { newTraceId } from '../utils/ids'

registerSchemasProvider(() => mockSchemas)

export interface MockRequest {
  method: string
  url: string
  body?: unknown
  headers?: Record<string, string>
}

export interface MockResponse {
  status: number
  body: { code: number; message: string; data?: unknown; trace_id: string }
  headers?: Record<string, string>
}

// ---- 契约错误 → data 附加结构模板（规范 §6；X-Mock-Scenario 注入用） ----
const SCENARIO_DATA_TEMPLATES: Record<number, unknown> = {
  40001: { field_errors: [{ field: 'name', reason: 'Mock 注入：门店名称不能为空' }] },
  40902: { occupied_store_code: 'S1002' },
  40904: { pending_request_id: 'CR-2026-MOCK' },
  40906: { allowed_targets: ['OPEN', 'CLOSING'] },
  40907: { missing_items: [{ item: '营业执照', reason: 'Mock 注入：核心证照缺失' }] },
  40913: { failed_conditions: [{ condition: '迁移一致率', actual: '97.2%', required: '100%' }] },
  40917: {
    similar_stores: [
      { code: 'S1001', name: '上海101号店', address: '上海市浦东新区示例路1号', brand_code: 'JJ', room_count: 120, similarity: 0.95 },
    ],
  },
}

interface CompiledRoute {
  def: MockEndpointDef
  regex: RegExp
  paramNames: string[]
}

const routes: CompiledRoute[] = mockEndpoints.map((def) => {
  const names: string[] = []
  const pattern = def.path
    .replace(/[.()+?^$|]/g, '\\$&')
    .replace(/\{(\w+)\}/g, (_, name: string) => {
      names.push(name)
      return '([^/]+)'
    })
  return { def, regex: new RegExp(`^${pattern}$`), paramNames: names }
})

function matchRoute(method: string, pathname: string): { def: MockEndpointDef; params: Record<string, string> } | null {
  const m = method.toLowerCase()
  for (const r of routes) {
    if (r.def.method.toLowerCase() !== m) continue
    const hit = r.regex.exec(pathname)
    if (!hit) continue
    const params: Record<string, string> = {}
    r.paramNames.forEach((name, i) => {
      params[name] = decodeURIComponent(hit[i + 1] ?? '')
    })
    return { def: r.def, params }
  }
  return null
}

function bearerTokenOf(headers: Record<string, string>): string | undefined {
  const raw = headers['authorization'] ?? headers['Authorization']
  if (!raw) return undefined
  const m = /^Bearer\s+(.+)$/i.exec(raw.trim())
  return m ? m[1]! : undefined
}

/** HMAC 三头演示校验：三头齐全即放行（真实签名校验在网关，Mock 不复算） */
function hmacValid(headers: Record<string, string>): boolean {
  return !!(headers['x-client-id'] && headers['x-timestamp'] && headers['x-signature'])
}

function authFailure(def: MockEndpointDef, session: MockSession | null, headers: Record<string, string>): HandlerResult | null {
  switch (def.auth) {
    case 'none':
      return null
    case 'hmac':
      return hmacValid(headers) ? null : { code: 40106 }
    case 'webhook':
      return null
    case 'internal':
      if (!session) return { code: 40101 }
      if (session.domain !== 'internal') return { code: 40101, message: '内部域接口不接受外部 token（域隔离）' }
      return null
    case 'external':
      if (!session) return { code: 40101 }
      if (session.domain !== 'external') return { code: 40101, message: '外部域接口不接受内部 token（域隔离）' }
      return null
    case 'any':
      return session ? null : { code: 40101 }
    default:
      return null
  }
}

function envelope(result: HandlerResult, traceId: string): MockResponse {
  const def = ERROR_CODES[result.code]
  const status = result.code === 0 ? 200 : (def?.http ?? 400)
  return {
    status,
    body: {
      code: result.code,
      message: result.message ?? def?.message ?? 'ok',
      data: result.data ?? null,
      trace_id: traceId,
    },
  }
}

/** schema 合成兜底：按契约 data 形状生成演示数据 */
function synthesizeFor(def: MockEndpointDef, seedKey: string): unknown {
  const shape = def.data
  if (shape.kind === 'empty') return {}
  const seed = [...seedKey].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
  if (shape.kind === 'list') {
    const items = Array.from({ length: 8 }, (_, i) => synthesize(shape.item as SchemaNode, { seed: seed + i, depth: 0 }))
    const extras: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(shape.extras ?? {})) extras[k] = synthesize(v, { seed: seed + 99, depth: 0 })
    return { list: items, total: 8, page: 1, size: 20, ...extras }
  }
  const base = synthesize(shape.schema as SchemaNode, { seed, depth: 0 }) as Record<string, unknown>
  const extras: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(shape.extras ?? {})) extras[k] = synthesize(v, { seed: seed + 99, depth: 0 })
  return { ...(base ?? {}), ...extras }
}

/**
 * Mock 主入口（纯函数）：返回 HTTP 状态与信封；未匹配契约路径 → 404 信封。
 */
export function handleMockRequest(req: MockRequest): MockResponse {
  const traceId = newTraceId()
  const delayHeader = Number(req.headers?.['x-mock-delay'] ?? 0)
  void delayHeader // 延迟由 plugin 层处理（异步）；纯函数内忽略

  const url = new URL(req.url, 'http://mock.local')
  const matched = matchRoute(req.method, url.pathname)

  // 场景注入：X-Mock-Scenario: <错误码>（或 error:<错误码>），契约路径命中即返回对应错误
  const scenarioRaw = req.headers?.['x-mock-scenario'] ?? req.headers?.['X-Mock-Scenario']
  const scenario = scenarioRaw ? Number(String(scenarioRaw).replace(/^error:/, '')) : NaN
  if (matched && Number.isFinite(scenario) && scenario !== 0) {
    const def = ERROR_CODES[scenario]
    if (def) return envelope({ code: scenario, data: SCENARIO_DATA_TEMPLATES[scenario] }, traceId)
  }

  if (!matched) {
    return envelope({ code: 40401, message: 'Mock 未注册该契约路径' }, traceId)
  }

  const { def, params } = matched
  const headers: Record<string, string> = {}
  for (const [k, v] of Object.entries(req.headers ?? {})) headers[k.toLowerCase()] = String(v)
  const session = getSessionByToken(bearerTokenOf(headers))

  const authFail = authFailure(def, session, headers)
  if (authFail) return envelope(authFail, traceId)

  const handler = builtinHandlers[def.id]
  if (handler) {
    const result = handler({
      pathParams: params,
      query: url.searchParams,
      body: req.body,
      session,
      token: bearerTokenOf(headers),
    })
    // 飞书授权入口 Mock：以 302 + Location 模拟 IdP 回跳（真实联调时由后端 302 到 accounts.feishu.cn）
    if (result.redirect) {
      return {
        status: 302,
        headers: { Location: result.redirect },
        body: { code: 0, message: 'ok', data: null, trace_id: traceId },
      }
    }
    return envelope(result, traceId)
  }

  // 兜底：按契约 schema 合成（seed 由 method+path 决定，翻页/刷新稳定）
  return envelope({ code: 0, data: synthesizeFor(def, `${req.method.toUpperCase()} ${def.path}`) }, traceId)
}
