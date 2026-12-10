/**
 * Nova Toast 全局单例队列（HOTE-25 规范 §4.1 / §7）：
 * 顶部居中、最多 3 条堆叠、error 停留 4s / 其余 3s、hover 暂停计时、可手动关闭。
 * 替代直接调用 ElMessage，供页面与 http 层统一消费。
 */
import { createApp, reactive } from 'vue'
import NovaToastHost from './NovaToastHost.vue'

export type NovaToastType = 'success' | 'error' | 'warning' | 'info'

export interface NovaToastItem {
  id: number
  type: NovaToastType
  message: string
  duration: number
  /** 剩余毫秒（hover 暂停时结算） */
  remaining: number
  timer: ReturnType<typeof setTimeout> | null
  pausedAt: number
}

export interface NovaToastOptions {
  /** 停留毫秒；error 默认 4000，其余 3000；0 = 不自动关闭 */
  duration?: number
}

const MAX_VISIBLE = 3
const toasts = reactive<NovaToastItem[]>([])
let seq = 0
let hostMounted = false

function ensureHost() {
  if (hostMounted || typeof document === 'undefined') return
  const container = document.createElement('div')
  container.className = 'nova-toast-root'
  document.body.appendChild(container)
  createApp(NovaToastHost, {
    toasts,
    onClose: close,
    onPause: pause,
    onResume: resume,
  }).mount(container)
  hostMounted = true
}

function arm(item: NovaToastItem) {
  if (item.duration <= 0) return
  item.pausedAt = Date.now()
  item.timer = setTimeout(() => close(item.id), item.remaining)
}

function pause(id: number) {
  const item = toasts.find((t) => t.id === id)
  if (!item || !item.timer) return
  clearTimeout(item.timer)
  item.timer = null
  item.remaining = Math.max(item.remaining - (Date.now() - item.pausedAt), 300)
}

function resume(id: number) {
  const item = toasts.find((t) => t.id === id)
  if (!item || item.timer || item.duration <= 0) return
  arm(item)
}

export function close(id: number) {
  const idx = toasts.findIndex((t) => t.id === id)
  if (idx === -1) return
  const [item] = toasts.splice(idx, 1)
  if (item?.timer) clearTimeout(item.timer)
}

function show(type: NovaToastType, message: string, opts: NovaToastOptions = {}) {
  ensureHost()
  // 超出上限先移除最早一条，避免无限堆叠遮挡页面
  while (toasts.length >= MAX_VISIBLE) close(toasts[0]!.id)
  const duration = opts.duration ?? (type === 'error' ? 4000 : 3000)
  const item: NovaToastItem = {
    id: ++seq,
    type,
    message,
    duration,
    remaining: duration,
    timer: null,
    pausedAt: 0,
  }
  toasts.push(item)
  arm(item)
  return { close: () => close(item.id) }
}

export const novaToast = {
  success: (message: string, opts?: NovaToastOptions) => show('success', message, opts),
  error: (message: string, opts?: NovaToastOptions) => show('error', message, opts),
  warning: (message: string, opts?: NovaToastOptions) => show('warning', message, opts),
  info: (message: string, opts?: NovaToastOptions) => show('info', message, opts),
}