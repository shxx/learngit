/**
 * 契约代码生成器：openapi/openapi-v1.0.yaml（M0 冻结基线）→
 *   1) src/api/types.gen.ts      —— schema 与各接口出入参 TS 类型
 *   2) src/api/endpoints.gen.ts  —— 端点注册表 + 类型化请求函数（依赖 src/api/http.ts 的 request）
 *   3) src/mock/contract.gen.ts  —— Mock 引擎消费的端点描述符与 schema 快照
 *
 * 运行：npm run gen:api（node scripts/generate-api.mjs）
 * 约束：生成文件禁止手改；契约变更须走契约变更流程并重新生成（OpenAPI diff 检查）。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import yaml from 'yaml'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const spec = yaml.parse(readFileSync(join(root, 'openapi', 'openapi-v1.0.yaml'), 'utf8'))

const PAGINATED_REF = '#/components/schemas/PaginatedList'
const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options']

// ---------- 基础工具 ----------
const pascal = (s) => cap(String(s || '').replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : '')))
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const refName = (ref) => (ref ? String(ref).split('/').pop() : undefined)
const isHttpMethod = (m) => METHODS.includes(m)
const safeKey = (k) => (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k))
const escDesc = (d) => String(d ?? '').replace(/\*\//g, '*\\/')
const typeNameFor = (opId, suffix) => `${pascal(opId)}${suffix}`

// ---------- 类型发射 ----------
function emitType(schema, indent) {
  if (schema === undefined || schema === null) return 'unknown'
  if (schema.$ref) return refName(schema.$ref) || 'unknown'
  if (schema.allOf) return schema.allOf.map((s) => emitType(s, indent)).join(' & ')
  if (schema.oneOf || schema.anyOf) {
    const u = (schema.oneOf || schema.anyOf).map((s) => emitType(s, indent)).join(' | ')
    return schema.nullable ? `(${u}) | null` : u
  }
  if (Array.isArray(schema.enum)) {
    const u = schema.enum.map((v) => (typeof v === 'number' ? String(v) : JSON.stringify(v))).join(' | ')
    return schema.nullable ? `(${u}) | null` : u
  }
  switch (schema.type) {
    case 'string':
      return schema.nullable ? 'string | null' : 'string'
    case 'integer':
    case 'number':
      return schema.nullable ? 'number | null' : 'number'
    case 'boolean':
      return schema.nullable ? 'boolean | null' : 'boolean'
    case 'array':
      return `${emitType(schema.items ?? {}, indent)}[]`
    case 'object': {
      const props = schema.properties || {}
      const required = new Set(schema.required || [])
      const lines = []
      for (const [k, v] of Object.entries(props)) {
        const t = emitType(v, indent + '  ')
        const q = required.has(k) ? '' : '?'
        const desc = v && v.description ? ` /** ${escDesc(v.description)} */` : ''
        lines.push(`${indent}${safeKey(k)}${q}: ${t};${desc}`)
      }
      if (schema.additionalProperties) {
        const t = schema.additionalProperties === true ? 'unknown' : emitType(schema.additionalProperties, indent + '  ')
        lines.push(`${indent}[key: string]: ${t};`)
      }
      if (!lines.length) return schema.nullable ? 'Record<string, unknown> | null' : 'Record<string, unknown>'
      const body = `{\n${lines.join('\n')}\n${indent}}`
      return schema.nullable ? `(${body}) | null` : body
    }
    default:
      return 'unknown'
  }
}

// ---------- 响应 data 归一 ----------
function pickResponseSchema(op) {
  const responses = op.responses || {}
  const r = responses['200'] || responses['201'] || responses['202'] || responses['default']
  const c = r && r.content
  return c && c['application/json'] ? c['application/json'].schema : undefined
}

function extractEnvelopeData(op) {
  const s = pickResponseSchema(op)
  if (!s) return { kind: 'empty' }
  if (s.allOf) {
    const member = s.allOf.find(
      (m) => !m.$ref && m.type === 'object' && m.properties && Object.prototype.hasOwnProperty.call(m.properties, 'data'),
    )
    if (member) return { kind: 'envelope-data', dataSchema: member.properties.data }
    return { kind: 'envelope-data', dataSchema: s }
  }
  return { kind: 'envelope-data', dataSchema: s }
}

function normalizeDataShape(dataSchema) {
  if (!dataSchema) return { kind: 'empty' }
  if (dataSchema.allOf) {
    const hasPaginated = dataSchema.allOf.some((m) => m.$ref === PAGINATED_REF)
    if (hasPaginated) {
      let itemSchema
      const extrasProps = {}
      for (const m of dataSchema.allOf) {
        if (m.$ref || m.type !== 'object') continue
        if (m.properties?.list?.items) itemSchema = m.properties.list.items
        for (const [k, v] of Object.entries(m.properties || {})) if (k !== 'list') extrasProps[k] = v
      }
      return { kind: 'list', itemSchema, extras: Object.keys(extrasProps).length ? extrasProps : undefined }
    }
    return { kind: 'raw', topSchema: dataSchema }
  }
  return { kind: 'raw', topSchema: dataSchema }
}

// ---------- 参数归一 ----------
function collectParams(op) {
  const resolved = []
  for (const p of op.parameters || []) {
    if (p.$ref) {
      const shared = spec.components?.parameters?.[refName(p.$ref)]
      if (shared) resolved.push(shared)
    } else resolved.push(p)
  }
  return { query: resolved.filter((p) => p.in === 'query'), path: resolved.filter((p) => p.in === 'path') }
}

const pathParamNames = (path) => [...String(path).matchAll(/\{(\w+)\}/g)].map((m) => m[1])

function paramsObjectSchema(params) {
  const props = {}
  const required = []
  for (const p of params) {
    props[p.name] = { ...(p.schema || {}), description: p.description || p.schema?.description }
    if (p.required) required.push(p.name)
  }
  return { type: 'object', properties: props, required: required.length ? required : undefined }
}

function authOf(op) {
  const sec = op.security !== undefined ? op.security : spec.security || []
  const schemes = new Set()
  for (const s of sec) for (const k of Object.keys(s)) schemes.add(k)
  if (schemes.has('webhookSignature')) return 'webhook'
  if (schemes.has('hmacClientId')) return 'hmac'
  const i = schemes.has('bearerInternal')
  const e = schemes.has('bearerExternal')
  if (i && e) return 'any'
  if (i) return 'internal'
  if (e) return 'external'
  return 'none'
}

// ---------- 收集操作 ----------
const ops = []
for (const [path, item] of Object.entries(spec.paths || {})) {
  for (const [method, op] of Object.entries(item)) {
    if (!isHttpMethod(method) || !op || typeof op !== 'object' || !op.operationId) continue
    ops.push({ id: op.operationId, method: method.toLowerCase(), path, op, tag: (op.tags || [])[0] || '' })
  }
}
const seen = new Set()
for (const o of ops) {
  if (seen.has(o.id)) throw new Error(`duplicate operationId: ${o.id}`)
  seen.add(o.id)
}
ops.sort((a, b) => (a.path === b.path ? a.method.localeCompare(b.method) : a.path.localeCompare(b.path)))

// ---------- 每操作的生成信息 ----------
for (const o of ops) {
  const { query, path: pathParams } = collectParams(o.op)
  const bodySchema = o.op.requestBody?.content?.['application/json']?.schema
  const { dataSchema } = extractEnvelopeData(o.op)
  const shape = normalizeDataShape(dataSchema)
  const pathNames = pathParamNames(o.path)
  const pathParamsResolved = pathNames.map(
    (n) => pathParams.find((p) => p.name === n) || { name: n, schema: { type: 'string' }, description: `路径参数 ${n}` },
  )

  const typeDefs = []
  if (pathNames.length) typeDefs.push(`export type ${typeNameFor(o.id, 'Path')} = ${emitType(paramsObjectSchema(pathParamsResolved), '')}`)
  if (query.length) typeDefs.push(`export type ${typeNameFor(o.id, 'Query')} = ${emitType(paramsObjectSchema(query), '')}`)
  if (bodySchema) typeDefs.push(`export type ${typeNameFor(o.id, 'Body')} = ${emitType(bodySchema, '')}`)

  let dataTypeName
  let dataTypeDef = null
  if (shape.kind === 'empty') {
    dataTypeName = 'Record<string, never>'
  } else if (shape.kind === 'list') {
    const itemType = shape.itemSchema ? emitType(shape.itemSchema, '  ') : 'unknown'
    const listType = `Array<${itemType.replace(/;\s*$/, '')}>`
    const extras = shape.extras
      ? Object.entries(shape.extras)
          .map(([k, v]) => `${safeKey(k)}?: ${emitType(v, '  ')};`)
          .join('\n  ')
      : ''
    dataTypeDef = `export interface ${typeNameFor(o.id, 'Data')} {\n  /** 总条数 */ total: number\n  /** 当前页码（1 起） */ page: number\n  /** 每页条数 */ size: number\n  list: ${listType}\n${extras ? extras + '\n' : ''}}`
    dataTypeName = typeNameFor(o.id, 'Data')
  } else if (shape.topSchema?.$ref) {
    dataTypeName = refName(shape.topSchema.$ref)
  } else if (shape.topSchema && (shape.topSchema.type === 'object' || shape.topSchema.allOf)) {
    const t = emitType(shape.topSchema, '')
    if (t.startsWith('{')) {
      dataTypeDef = `export interface ${typeNameFor(o.id, 'Data')} ${t}`
      dataTypeName = typeNameFor(o.id, 'Data')
    } else {
      dataTypeDef = `export type ${typeNameFor(o.id, 'Data')} = ${t}`
      dataTypeName = typeNameFor(o.id, 'Data')
    }
  } else {
    dataTypeName = 'unknown'
  }

  // x-skip-global-handling：该端点的业务错误由调用方（回调页）自行按 code 就地展示，
  // 生成函数透传 skipGlobalHandling 给 request()，绕开全局逐码段与 401 自动跳登录处置。
  const selfHandle = o.op['x-skip-global-handling'] === true
  const optsParts = []
  if (pathNames.length) optsParts.push(`path: ${typeNameFor(o.id, 'Path')}`)
  if (query.length) optsParts.push(`query?: ${typeNameFor(o.id, 'Query')}`)
  if (bodySchema) optsParts.push(`body?: ${typeNameFor(o.id, 'Body')}`)
  if (selfHandle) optsParts.push('skipGlobalHandling?: boolean')
  const optsType = optsParts.length ? `{ ${optsParts.join('; ')} }` : null

  const callParts = []
  if (pathNames.length) callParts.push(`path: opts.path`)
  if (query.length) callParts.push(`query: opts.query`)
  if (bodySchema) callParts.push(`body: opts.body`)
  if (selfHandle) callParts.push('skipGlobalHandling: opts.skipGlobalHandling ?? true')

  o._gen = { typeDefs, dataTypeName, dataTypeDef, optsType, callParts, shape, selfHandle }
}

// ---------- 输出 types.gen.ts ----------
const named = Object.keys(spec.components?.schemas || {})
const T = []
T.push('/* eslint-disable */')
T.push('/**')
T.push(' * 本文件由 scripts/generate-api.mjs 从 openapi/openapi-v1.0.yaml 生成，禁止手工修改。')
T.push(` * 契约基线：契约三件套 v1.0（2026-12-04 M0 冻结）；当前 ${ops.length} operations / ${named.length} schemas。`)
T.push(' */')
T.push('')
T.push('export type ApiCode = number')
T.push('')
for (const name of named) {
  const sch = spec.components.schemas[name]
  const desc = sch.description ? ` /** ${escDesc(sch.description)} */` : ''
  const hasProps = sch.properties && Object.keys(sch.properties).length > 0
  if (hasProps) {
    T.push(`export interface ${name} ${desc}`.trimEnd())
    T.push(emitType(sch, ''))
  } else {
    T.push(`export type ${name} = ${emitType(sch, '')}${desc}`)
  }
  T.push('')
}
for (const o of ops) {
  for (const d of o._gen.typeDefs) T.push(d)
  if (o._gen.dataTypeDef) T.push(o._gen.dataTypeDef)
}
writeFileSync(join(root, 'src/api/types.gen.ts'), T.join('\n') + '\n', 'utf8')

// ---------- 输出 endpoints.gen.ts ----------
const E = []
E.push('/* eslint-disable */')
E.push('/**')
E.push(' * 本文件由 scripts/generate-api.mjs 生成，禁止手工修改。')
E.push(` * 每个函数对应契约 ${ops.length} operation 之一；路径与鉴权以 yaml 原样为准（admin 前缀 /api/admin/v1，open-api 前缀 /open-api/v1）。`)
E.push(' */')
E.push("import { request } from './http'")
E.push('import type {')
const usedTypes = new Set()
for (const o of ops) {
  const { query } = collectParams(o.op)
  const hasBody = !!o.op.requestBody?.content?.['application/json']?.schema
  const hasPath = pathParamNames(o.path).length > 0
  if (hasPath) usedTypes.add(typeNameFor(o.id, 'Path'))
  if (query.length) usedTypes.add(typeNameFor(o.id, 'Query'))
  if (hasBody) usedTypes.add(typeNameFor(o.id, 'Body'))
  // Data 类型可能是内联生成的 XxxData，也可能是直接引用 schema 名（$ref），两者都需导入
  if (o._gen.dataTypeDef) usedTypes.add(o._gen.dataTypeName)
  else if (/^[A-Z]\w*$/.test(o._gen.dataTypeName)) usedTypes.add(o._gen.dataTypeName)
}
E.push('  ' + [...usedTypes].sort().join(',\n  ') + ',')
E.push("} from './types.gen'")
E.push('')
E.push('export interface EndpointDef {')
E.push('  id: string')
E.push('  method: string')
E.push('  path: string')
E.push('  tag: string')
E.push("  auth: 'none' | 'internal' | 'external' | 'any' | 'hmac' | 'webhook'")
E.push('  summary?: string')
E.push('}')
E.push('')
E.push('export const endpoints: Record<string, EndpointDef> = {')
for (const o of ops) {
  const summary = String(o.op.summary || '').replace(/\s+/g, ' ').slice(0, 60)
  E.push(
    `  ${o.id}: { id: ${JSON.stringify(o.id)}, method: ${JSON.stringify(o.method)}, path: ${JSON.stringify(o.path)}, tag: ${JSON.stringify(o.tag)}, auth: ${JSON.stringify(authOf(o.op))}, summary: ${JSON.stringify(summary)} },`,
  )
}
E.push('}')
E.push('')
for (const o of ops) {
  const g = o._gen
  const summary = String(o.op.summary || o.tag || '').replace(/\s+/g, ' ')
  if (g.optsType) {
    E.push(`/** ${summary}（${o.method.toUpperCase()} ${o.path}） */`)
    E.push(`export function ${o.id}(opts: ${g.optsType}): Promise<${g.dataTypeName}> {`)
    E.push(`  return request<${g.dataTypeName}>({ id: ${JSON.stringify(o.id)}, ${g.callParts.join(', ')} })`)
    E.push('}')
  } else {
    E.push(`/** ${summary}（${o.method.toUpperCase()} ${o.path}） */`)
    E.push(`export function ${o.id}(): Promise<${g.dataTypeName}> {`)
    E.push(`  return request<${g.dataTypeName}>({ id: ${JSON.stringify(o.id)} })`)
    E.push('}')
  }
  E.push('')
}
writeFileSync(join(root, 'src/api/endpoints.gen.ts'), E.join('\n') + '\n', 'utf8')

// ---------- 输出 mock/contract.gen.ts ----------
const compact = (s) => JSON.parse(JSON.stringify(s))
const mockDefs = []
for (const o of ops) {
  const { dataSchema } = extractEnvelopeData(o.op)
  const shape = normalizeDataShape(dataSchema)
  let data
  if (shape.kind === 'empty') data = { kind: 'empty' }
  else if (shape.kind === 'list') data = { kind: 'list', item: shape.itemSchema ? compact(shape.itemSchema) : undefined, extras: shape.extras ? compact(shape.extras) : undefined }
  else data = { kind: 'plain', schema: compact(shape.topSchema) }
  mockDefs.push({ id: o.id, method: o.method, path: o.path, auth: authOf(o.op), tag: o.tag, data })
}
mkdirSync(join(root, 'src/mock'), { recursive: true })
const M = []
M.push('/* eslint-disable */')
M.push('/**')
M.push(' * 本文件由 scripts/generate-api.mjs 生成，禁止手工修改。')
M.push(' * Mock 引擎（src/mock/*）按端点描述符 + mockSchemas 合成契约响应；schema 内 $ref 字符串运行时解析。')
M.push(' */')
M.push('export type SchemaNode = Record<string, unknown>')
M.push('')
M.push('export interface MockDataShape {')
M.push("  kind: 'empty' | 'plain' | 'list'")
M.push('  schema?: SchemaNode')
M.push('  item?: SchemaNode')
M.push('  extras?: Record<string, SchemaNode>')
M.push('}')
M.push('')
M.push('export interface MockEndpointDef {')
M.push('  id: string')
M.push('  method: string')
M.push('  path: string')
M.push("  auth: 'none' | 'internal' | 'external' | 'any' | 'hmac' | 'webhook'")
M.push('  tag: string')
M.push('  data: MockDataShape')
M.push('}')
M.push('')
M.push(`export const mockSchemas: Record<string, SchemaNode> = ${JSON.stringify(spec.components.schemas, null, 2)}`)
M.push('')
M.push(`export const mockEndpoints: MockEndpointDef[] = ${JSON.stringify(mockDefs, null, 2)}`)
M.push('')
writeFileSync(join(root, 'src/mock/contract.gen.ts'), M.join('\n') + '\n', 'utf8')

// ---------- 汇总 ----------
const tagCounts = {}
for (const o of ops) tagCounts[o.tag] = (tagCounts[o.tag] || 0) + 1
console.log(`✔ 生成完成：${ops.length} operations / ${named.length} schemas / ${Object.keys(tagCounts).length} tags`)
for (const [t, c] of Object.entries(tagCounts)) console.log(`   - ${t}: ${c}`)
