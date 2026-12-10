/**
 * Nova 确认弹窗服务（HOTE-25 规范 §4.3/§4.4）：封装 ElMessageBox，
 * 统一令牌样式、动词按钮文案、取消在前、主按钮 loading、Esc/遮罩=取消。
 * 复用 ElMessageBox 内建 focus trap 与关闭后焦点归还。
 */
import { ElMessageBox } from 'element-plus'

export interface NovaConfirmOptions {
  title: string
  message: string
  /** warning=一般确认；danger=危险操作（红色主按钮、焦点落取消）；info=告知确认 */
  type?: 'warning' | 'danger' | 'info'
  /** 动词短语（"注销""删除""提交"），不用"确定/OK" */
  confirmText?: string
  cancelText?: string
  /** 确认后执行的异步动作：期间主按钮 loading；失败保持弹窗可重试 */
  onConfirm?: () => Promise<void> | void
  /** 点击遮罩是否关闭（=取消），默认 true */
  maskClosable?: boolean
}

/** 返回 true=用户确认且动作成功；false=取消/关闭 */
export async function novaConfirm(opts: NovaConfirmOptions): Promise<boolean> {
  const type = opts.type ?? 'warning'
  const promise = ElMessageBox.confirm(opts.message, opts.title, {
    confirmButtonText: opts.confirmText ?? '确认',
    cancelButtonText: opts.cancelText ?? '取消',
    type: type === 'danger' ? 'error' : type,
    customClass: `nova-message-box nova-message-box--${type}`,
    closeOnClickModal: opts.maskClosable ?? true,
    closeOnPressEscape: true,
    lockScroll: true,
    beforeClose: opts.onConfirm
      ? (action, instance, done) => {
          if (action !== 'confirm') {
            done()
            return
          }
          instance.confirmButtonLoading = true
          Promise.resolve(opts.onConfirm!())
            .then(() => done())
            .catch(() => {
              // 失败保持弹窗、恢复按钮；错误文案由全局 http toast 承载
              instance.confirmButtonLoading = false
            })
        }
      : undefined,
  })
  // 危险操作默认焦点落取消按钮（规范 §3.1），覆盖 MessageBox 默认聚焦主按钮的行为
  if (type === 'danger') {
    setTimeout(() => {
      document
        .querySelector<HTMLButtonElement>('.nova-message-box--danger .el-message-box__btns .el-button:first-child')
        ?.focus()
    }, 0)
  }
  try {
    await promise
    return true
  } catch {
    return false
  }
}