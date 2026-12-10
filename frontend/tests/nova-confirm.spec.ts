/**
 * HOTE-25 规范 §4.3：确认弹窗请求失败 → 保持弹窗、顶部错误条、按钮恢复可点击；重试成功后关闭。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { novaConfirm } from '@/components/nova/confirm'

async function waitFor<T>(probe: () => T | null | undefined, timeout = 8000): Promise<T> {
  const start = Date.now()
  for (;;) {
    const v = probe()
    if (v) return v
    if (Date.now() - start > timeout) throw new Error('waitFor 超时')
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
  }
}

function confirmBtn(): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>('.nova-message-box .el-message-box__btns .el-button--primary')
}

function boxVisible(): boolean {
  const box = document.querySelector<HTMLElement>('.nova-message-box')
  return !!box && box.style.display !== 'none' && !!box.closest('.el-overlay')?.querySelector('.el-message-box')
}

afterEach(async () => {
  // 清理残留弹层：按 Esc 取消所有 MessageBox
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await new Promise((r) => setTimeout(r, 300))
  document.body.innerHTML = ''
})

describe('novaConfirm 失败处置（规范 §4.3）', () => {
  it('请求失败：保持弹窗 + 顶部错误条 + 按钮恢复；重试成功后关闭并返回 true', async () => {
    const onConfirm = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('网络异常，请稍后重试'))
      .mockResolvedValueOnce(undefined)

    const result = novaConfirm({
      title: '注销确认',
      message: '确定注销当前会话吗？',
      confirmText: '注销',
      onConfirm,
    })

    const btn = await waitFor(confirmBtn)
    btn.click()

    // 失败后错误条出现，弹窗仍在
    const bar = await waitFor(() => document.querySelector<HTMLElement>('.nova-message-box__error'))
    expect(bar.textContent).toBe('网络异常，请稍后重试')
    expect(bar.getAttribute('role')).toBe('alert')
    expect(boxVisible()).toBe(true)

    // 按钮恢复可点击（loading 移除）
    await waitFor(() => (confirmBtn()?.classList.contains('is-loading') ? null : true))

    // 重试成功 → 弹窗关闭，返回 true
    confirmBtn()!.click()
    await expect(result).resolves.toBe(true)
    expect(onConfirm).toHaveBeenCalledTimes(2)
  })

  it('取消：返回 false，不执行 onConfirm', async () => {
    const onConfirm = vi.fn()
    const result = novaConfirm({ title: '注销确认', message: '确定注销当前会话吗？', onConfirm })
    const cancel = await waitFor(() =>
      document.querySelector<HTMLButtonElement>('.nova-message-box .el-message-box__btns .el-button:not(.el-button--primary)'),
    )
    cancel.click()
    await expect(result).resolves.toBe(false)
    expect(onConfirm).not.toHaveBeenCalled()
  })
})