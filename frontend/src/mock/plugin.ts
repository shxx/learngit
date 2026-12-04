/**
 * Vite dev-server Mock 中间件（Mock 先行策略）：
 *
 * - VITE_USE_MOCK=true 时拦截 /api/admin 与 /open-api（及出站 /webhooks）请求，
 *   交给 src/mock/server.ts 的契约路由器处理；后端就绪后关闭开关即切真实联调。
 * - JSON body 解析失败 → 40001 信封；X-Mock-Delay 毫秒延迟模拟弱网。
 */
import type { Connect, Plugin } from 'vite'
import { handleMockRequest, type MockRequest } from './server'

const PREFIXES = ['/api/admin', '/open-api', '/webhooks']

function readBody(req: Connect.IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8')
      if (!raw) return resolve(undefined)
      try {
        resolve(JSON.parse(raw))
      } catch {
        resolve(raw)
      }
    })
    req.on('error', () => resolve(undefined))
  })
}

export function mockServerPlugin(): Plugin {
  return {
    name: 'hsl-mock-server',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? ''
        const pathname = url.split('?')[0] ?? ''
        if (!PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return next()
        if (!req.method) return next()

        const headers: Record<string, string> = {}
        for (const [k, v] of Object.entries(req.headers)) {
          if (typeof v === 'string') headers[k.toLowerCase()] = v
          else if (Array.isArray(v)) headers[k.toLowerCase()] = v[0] ?? ''
        }

        const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? await readBody(req) : undefined
        const mockReq: MockRequest = { method: req.method, url, body, headers }

        const delay = Number(headers['x-mock-delay'] ?? 0)
        if (delay > 0 && delay < 10_000) await new Promise((r) => setTimeout(r, delay))

        const out = handleMockRequest(mockReq)
        res.statusCode = out.status
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('X-Mock', '1')
        res.end(JSON.stringify(out.body))
      })
    },
  }
}
