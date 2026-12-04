/**
 * 契约 schema → 演示数据合成器（Mock 先行，FE1-01）。
 *
 * 从 mock/contract.gen.ts 的 schema 快照合成响应数据；确定性种子保证翻页/刷新稳定。
 * 业务语义强的端点（登录/权限/门店/工作台等）由 handlers.ts 覆盖，本文件兜底其余接口。
 */
import type { SchemaNode } from './contract.gen'

export interface SynthContext {
  seed: number
  depth: number
}

/** 简易可复现随机（mulberry32） */
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const BRANDS = ['JJ', 'XJ', 'JJH', 'MD', 'GS']
const CITIES = ['上海', '北京', '杭州', '南京', '苏州', '成都', '武汉', '西安']
const NAMES = ['张伟', '王芳', '李娜', '刘洋', '陈晨', '赵磊', '孙悦', '周婷', '吴昊', '郑洁']

function pick<T>(arr: T[], r: () => number): T {
  return arr[Math.floor(r() * arr.length)] as T
}

/** 按字段名/类型/描述启发式合成单值 */
function synthPrimitive(name: string, schema: SchemaNode, _ctx: SynthContext, r: () => number): unknown {
  const n = name.toLowerCase()
  if (Array.isArray(schema.enum)) {
    const idx = Math.floor(r() * schema.enum.length)
    return schema.enum[idx]
  }
  const type = schema.type as string | undefined
  if (type === 'boolean') return r() > 0.5
  if (type === 'integer' || type === 'number') {
    if (n.includes('version')) return 1 + Math.floor(r() * 5)
    if (n.includes('count') || n.includes('num') || n.includes('total') || n.includes('size') || n.includes('page'))
      return Math.floor(r() * 180) + 1
    if (n.includes('similarity')) return Number((0.8 + r() * 0.19).toFixed(2))
    if (n.includes('amount') || n.includes('rent') || n.includes('price')) return Math.floor(r() * 900000) + 100000
    return Math.floor(r() * 100)
  }
  if (type === 'string') {
    if (schema.format === 'date-time' || n.endsWith('_at')) return new Date(Date.now() - Math.floor(r() * 30) * 86400000).toISOString()
    if (schema.format === 'date') return '2026-1' + (1 + Math.floor(r() * 0)) + '-1' + Math.floor(r() * 10)
    if (n.includes('phone')) return '138' + String(10000000 + Math.floor(r() * 89999999))
    if (n.includes('email')) return `mock${Math.floor(r() * 1000)}@hotel.example.com`
    if (n.endsWith('_code') || n === 'code') {
      if (n.includes('brand')) return pick(BRANDS, r)
      if (n.includes('ext')) return `EXT-${1000 + Math.floor(r() * 9000)}`
      return `S${String(1000 + Math.floor(r() * 900))}`
    }
    if (n.includes('uuid') || n.endsWith('_id') || n === 'id') return `id-${Math.floor(r() * 90000) + 10000}`
    if (n.includes('org') && n.includes('path')) return '/集团/华东大区/上海城市'
    if (n.includes('url')) return '/mock/attachment/sample.pdf'
    if (n.includes('name')) {
      if (n.includes('store')) return `${pick(CITIES, r)}${Math.floor(r() * 900) + 100}号店`
      if (n.includes('user') || n.includes('manager') || n.includes('owner') || n.includes('approver'))
        return pick(NAMES, r)
      return `${pick(CITIES, r)}示例${Math.floor(r() * 900) + 100}门店`
    }
    if (n.includes('trace')) return `trc-${Math.floor(r() * 1e10).toString(16)}`
    if (n.includes('remark') || n.includes('reason') || n.includes('description') || n.includes('content'))
      return 'Mock 示例内容：数据由契约 schema 自动合成，联调后端就绪后以真实接口为准'
    if (n.includes('address')) return `${pick(CITIES, r)}市示例区示例路${Math.floor(r() * 999) + 1}号`
    if (n.includes('status')) return 'OPEN'
    return 'mock-value'
  }
  return 'mock-value'
}

function refNameOf(schema: SchemaNode): string | undefined {
  const ref = schema.$ref as string | undefined
  return ref ? ref.split('/').pop() : undefined
}

/** 递归合成；$ref 按 mockSchemas 解析；深度限 6 防循环 */
export function synthesize(schema: SchemaNode | undefined, ctx: SynthContext = { seed: 1, depth: 0 }): unknown {
  if (!schema) return null
  if (ctx.depth > 6) return null
  const r = rng(ctx.seed * 9301 + 49297)

  const ref = refNameOf(schema)
  if (ref) {
    const resolved = lookupSchema(ref)
    if (resolved) return synthesize(resolved, { seed: ctx.seed, depth: ctx.depth + 1 })
    return null
  }

  if (schema.allOf) {
    const merged: SchemaNode = {}
    for (const part of schema.allOf as SchemaNode[]) {
      Object.assign(merged, synthesizeSchemaMerge(part, ctx))
    }
    return synthesize(merged, ctx)
  }

  if (Array.isArray(schema.enum)) return synthPrimitive('', schema, ctx, r)

  switch (schema.type) {
    case 'object': {
      const out: Record<string, unknown> = {}
      const props = (schema.properties || {}) as Record<string, SchemaNode>
      for (const [k, v] of Object.entries(props)) {
        const sub = { seed: ctx.seed + hash(k), depth: ctx.depth + 1 }
        out[k] = synthesize(v, sub)
      }
      return out
    }
    case 'array': {
      const count = 3 + Math.floor(r() * 3)
      const items: unknown[] = []
      for (let i = 0; i < count; i++) {
        items.push(synthesize((schema.items as SchemaNode) || {}, { seed: ctx.seed + i * 17, depth: ctx.depth + 1 }))
      }
      return items
    }
    default:
      return synthPrimitive('', schema, ctx, r)
  }
}

function synthesizeSchemaMerge(part: SchemaNode, _ctx: SynthContext): SchemaNode {
  const ref = refNameOf(part)
  if (ref) return lookupSchema(ref) || {}
  return part
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

// 循环依赖规避：contract.gen 只在 server.ts 引入，这里通过注入器获取 schemas
let schemasProvider: () => Record<string, SchemaNode> = () => ({})
export function registerSchemasProvider(fn: () => Record<string, SchemaNode>) {
  schemasProvider = fn
}
function lookupSchema(name: string): SchemaNode | undefined {
  return schemasProvider()[name]
}
