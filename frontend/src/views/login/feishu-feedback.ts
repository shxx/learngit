/**
 * HOTE-14 飞书登录反馈态：设计稿 4 类文案 + 门禁裁决 2「错误码 ↔ 提示条」映射。
 *
 * 单一事实来源：回调页按错误码得到 feedbackKey，经 router 传到登录页 query.feishu_error；
 * 登录页据本表渲染 el-alert（与 logoutTip 互斥、同一位置）。
 * 文案以设计稿为准，不暴露 error 码/堆栈/接口细节（AC-05/06/07）。
 */
export type FeishuFeedbackType = 'info' | 'error' | 'warning'

export interface FeishuFeedback {
  type: FeishuFeedbackType
  text: string
}

/**
 * 展示文案（设计稿 §核心组件与状态 2「授权结果提示条」最终文案，门禁裁决 2 采纳）。
 * key 同时作为登录页 query.feishu_error 取值。
 */
export const FEISHU_FEEDBACK: Record<string, FeishuFeedback> = {
  // 用户在飞书侧取消/拒绝（7.3 纯前端，不调后端）→ info
  cancelled: { type: 'info', text: '已取消飞书登录，可继续使用账号密码或重新登录' },
  // code 过期/无效、state 校验失败、token 换取失败、参数缺失 → error
  invalid: { type: 'error', text: '飞书登录失败：授权已失效，请重新发起登录' },
  // 飞书服务暂时不可用 / 网络异常 / 限流 → error
  unavailable: { type: 'error', text: '飞书登录暂不可用，请稍后重试或使用账号密码登录' },
  // 未在白名单 / 无系统权限（40307）→ warning
  no_access: { type: 'warning', text: '当前飞书账号无系统访问权限，请联系管理员' },
  // 绑定账号已冻结/已过期（40103，启用设计稿预留的「未绑定/停用」拆分，warning 组不变）→ warning
  frozen: { type: 'warning', text: '账号已停用，请联系管理员' },
}

/** 默认兜底（未知错误码 / 网络异常）：归入「稍后重试」降级文案 */
export const FEISHU_FEEDBACK_FALLBACK: FeishuFeedback = FEISHU_FEEDBACK.unavailable!

/**
 * 后端错误码 → 展示 key（门禁裁决 2 映射为准）。
 * - 40107/40108 → invalid；40001（code/state 缺失，契约 §7.2）亦归入 invalid
 * - 50301 → unavailable；42901 / 网络异常 / 未知码 → unavailable（兜底）
 * - 40307 → no_access；40103 → frozen
 */
export function feedbackKeyFromErrorCode(code: number): string {
  switch (code) {
    case 40107:
    case 40108:
    case 40001:
      return 'invalid'
    case 50301:
    case 42901:
      return 'unavailable'
    case 40307:
      return 'no_access'
    case 40103:
      return 'frozen'
    default:
      return 'unavailable'
  }
}

/** 登录页读 query.feishu_error 得到展示态；非法/缺失返回 null（不展示） */
export function feedbackFromQuery(value: unknown): FeishuFeedback | null {
  if (typeof value !== 'string' || !value) return null
  return FEISHU_FEEDBACK[value] ?? FEISHU_FEEDBACK_FALLBACK
}
