<script setup lang="ts">
/**
 * 工作台占位页（由 React src/pages/workbench/WorkbenchPage.tsx + workbench.css 用 Vue3 重写）。
 * 首版仅验证登录成功后的跳转闭环，正式页面由后续迭代交付。
 * 登录态通过 route.state 传入（React 版 useLocation().state），无状态时优雅降级。
 */
import { computed } from 'vue'

interface LoginState {
  name?: string
  storeName?: string
}

// vue-router 的 replace({ state }) 落在 history.state，对应 React 版 useLocation().state
const loginState = computed<LoginState>(() => {
  const s = (typeof window !== 'undefined' ? window.history.state : null) as LoginState | null
  return s && typeof s === 'object' ? s : {}
})
</script>

<template>
  <div class="workbench-page">
    <header class="workbench-header">
      <span class="workbench-logo">台</span>
      <strong>门店台账管理系统 · 工作台</strong>
    </header>
    <main class="workbench-main">
      <h2>登录成功{{ loginState.name ? `，${loginState.name}` : '' }}</h2>
      <p>工作台首页建设中，将由后续迭代交付。</p>
      <p v-if="loginState.storeName">当前门店：{{ loginState.storeName }}</p>
    </main>
  </div>
</template>

<style scoped>
/* React 版 workbench.css 迁移；令牌 --lb-* 见 legacy-brand.css */
.workbench-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--lb-bg-page);
}
.workbench-header {
  display: flex; align-items: center; gap: 12px; padding: 16px 24px;
  background: #fff; border-bottom: 1px solid var(--lb-border);
}
.workbench-logo {
  width: 36px; height: 36px; border-radius: var(--lb-radius-control);
  background: var(--lb-primary); color: #fff; display: grid; place-items: center;
  font-size: 17px; font-weight: 600;
}
.workbench-main { flex: 1; padding: 48px 24px; text-align: center; }
.workbench-main h2 { margin: 0; font-size: 22px; color: var(--lb-text-title); }
.workbench-main p { margin: 12px 0 0; font-size: 14px; color: var(--lb-text-body); }
</style>
