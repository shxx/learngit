<script setup lang="ts">
/**
 * HOTE-14 飞书 OAuth2 回调页（路由 /login/feishu/callback，匿名可达）。
 *
 * 契约 §7.2/7.3 + 设计稿状态机 + 门禁裁决 1/2：
 * - error 参数优先判断：error=access_denied（用户取消/拒绝）→ 纯前端，不调后端，回登录页展示 info 提示条。
 * - 其余一律 POST /v1/auth/feishu/callback {code,state}（门禁裁决 1：前端不做本地 state 校验，
 *   「state 不符 / 无 code → 不发 code 给后端」分支作废，由后端 40107 驱动 error 提示条）。
 * - 成功：setSession + ensurePermissions（auth store 内完成）→ 跳转 redirect_url（D5 相对路径白名单）。
 * - 失败：按「错误码 ↔ 提示条」映射回登录页就地展示（端点 skipGlobalHandling，错误不被全局拦截器吞掉）。
 *
 * 异常覆盖：加载中、参数缺失、网络异常、后端各错误码、redirect_url 非法（防开放跳转）。
 */
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api/types'
import { feedbackKeyFromErrorCode } from './feishu-feedback'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

/** 处理中（POST 换登录态 + 拉取权限元数据）；防止重复提交与空白页 */
const working = ref(true)

/** D5 防开放跳转：仅接受本站相对路径（以 / 开头且非 //），非法回退工作台首页 */
function safeRedirect(raw: unknown): string {
  return typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/dashboard'
}

/** 回登录页并带上反馈态 key（登录页据 feishu-feedback.ts 渲染 el-alert） */
function backToLogin(key: string) {
  void router.replace({ name: 'login', query: { feishu_error: key } })
}

onMounted(async () => {
  // ① 取消/拒绝授权：契约 7.3 纯前端，不调后端
  const error = route.query.error
  if (typeof error === 'string' && error) {
    backToLogin('cancelled')
    return
  }

  // ② 统一 POST code+state（缺失时传空串，由后端 40001 驱动「授权已失效」提示，不在前端判空拦截）
  const code = typeof route.query.code === 'string' ? route.query.code : ''
  const state = typeof route.query.state === 'string' ? route.query.state : ''
  try {
    const res = await auth.completeFeishuCallback(code, state)
    await router.replace(safeRedirect(res.redirect_url))
  } catch (e) {
    // ApiError 携带真实契约 code（skipGlobalHandling）；网络异常/未知码归入「暂不可用」降级
    const key = e instanceof ApiError ? feedbackKeyFromErrorCode(e.code) : 'unavailable'
    backToLogin(key)
  } finally {
    working.value = false
  }
})
</script>

<template>
  <div class="feishu-callback">
    <div v-if="working" class="feishu-loading" role="status" aria-live="polite">
      <el-icon class="is-loading" :size="28"><Loading /></el-icon>
      <p class="feishu-loading__title">正在完成飞书登录</p>
      <p class="feishu-loading__sub">请稍候，正在核验授权并拉取权限信息…</p>
    </div>
  </div>
</template>

<style scoped>
.feishu-callback {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-page);
}
.feishu-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 32px 40px;
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-2);
  color: var(--primary);
}
.feishu-loading__title {
  margin: 6px 0 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-1);
}
.feishu-loading__sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-3);
}
@media (prefers-reduced-motion: reduce) {
  .is-loading {
    animation: none;
  }
}
</style>
