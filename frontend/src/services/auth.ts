/**
 * 登录接口 mock（由 React src/services/auth.ts 用 Vue/TS 重写）。
 * 后续替换为真实网关接口时，仅需替换本文件实现。
 * 演示账号：SH0136 / 123456；其余组合返回失败。
 */
export interface LoginResult {
  name: string
  storeName: string
}

const DEMO_ACCOUNT = 'SH0136'
const DEMO_PASSWORD = '123456'

/** 模拟网络延迟，便于展示提交加载中状态 */
export async function mockLogin(account: string, password: string): Promise<LoginResult> {
  await new Promise((resolve) => setTimeout(resolve, 800))
  if (account.toUpperCase() === DEMO_ACCOUNT && password === DEMO_PASSWORD) {
    return { name: '王敏', storeName: '杭州西湖旗舰店' }
  }
  throw new Error('账号或密码错误，请核实后重试')
}

const REMEMBER_KEY = 'login:remembered-account'

/** 「记住账号」只存账号，永不存密码 */
export function getRememberedAccount(): string {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? ''
  } catch {
    // 隐私模式等 localStorage 不可用场景下静默降级
    return ''
  }
}

export function saveRememberedAccount(account: string | null): void {
  try {
    if (account) {
      localStorage.setItem(REMEMBER_KEY, account)
    } else {
      localStorage.removeItem(REMEMBER_KEY)
    }
  } catch {
    // 隐私模式等 localStorage 不可用场景下静默降级，不影响登录
  }
}
