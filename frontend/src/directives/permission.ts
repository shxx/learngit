/**
 * 按钮级权限指令 v-permission（FE1-01）。
 *
 * 用法：
 *   <el-button v-permission="'store:create'">新建门店</el-button>            —— 无权限直接移除节点
 *   <el-button v-permission.disable="'license:register'">登记证照</el-button> —— 无权限禁用（置灰可见）
 *
 * 依据 1.6 权限元数据 buttons[]；前端隐藏只是体验，服务端拦截器才是边界（架构 §4.3）。
 */
import type { Directive, DirectiveBinding } from 'vue'
import { useAuthStore } from '@/stores/auth'

type Mode = 'remove' | 'disable'

function apply(el: HTMLElement, binding: DirectiveBinding<string>, mode: Mode) {
  const auth = useAuthStore()
  const ok = auth.hasButton(binding.value)
  if (ok) return
  if (mode === 'remove') {
    el.style.display = 'none'
  } else {
    el.setAttribute('disabled', 'disabled')
    el.classList.add('is-disabled', 'v-permission-disabled')
    el.style.pointerEvents = 'none'
    el.setAttribute('aria-disabled', 'true')
    el.title = '无操作权限'
  }
}

export const vPermission: Directive<HTMLElement, string> = {
  mounted(el, binding) {
    const mode: Mode = binding.modifiers.disable ? 'disable' : 'remove'
    apply(el, binding, mode)
  },
  updated(el, binding) {
    // 权限元数据刷新后重新计算（角色变更 ≤60s 收敛）
    const mode: Mode = binding.modifiers.disable ? 'disable' : 'remove'
    if (mode === 'remove') el.style.display = ''
    else {
      el.removeAttribute('disabled')
      el.classList.remove('is-disabled', 'v-permission-disabled')
      el.style.pointerEvents = ''
    }
    apply(el, binding, mode)
  },
}

export default vPermission
