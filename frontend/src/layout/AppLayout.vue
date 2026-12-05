<script setup lang="ts">
/**
 * 业务页布局外壳（FE1-01 + HOTE-4 视觉改版，令牌已迁移 HOTE-10 基线）：海军蓝侧栏（权限元数据过滤菜单 + 金色描线）
 * + 白色顶栏（面包屑/全局搜索/通知/账号）+ #F8FAFC 内容区。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import SideMenu from './components/SideMenu.vue'
import TopBar from './components/TopBar.vue'

const auth = useAuthStore()
const route = useRoute()
const menuCollapsed = ref(false)

const pageTitle = computed(() => (route.meta.title as string) ?? '')
const dataScopeDesc = computed(() => auth.dataScope?.description ?? '')

/** 深色模式（原型 UED：右上角切换，记忆偏好） */
const isDark = ref(localStorage.getItem('sl-theme') === 'dark')

watch(
  isDark,
  (v) => {
    document.documentElement.classList.toggle('dark', v)
    localStorage.setItem('sl-theme', v ? 'dark' : 'light')
  },
  { immediate: true },
)
onMounted(() => {
  // 兜底：刷新后先于首帧恢复主题偏好
  document.documentElement.classList.toggle('dark', isDark.value)
})
</script>

<template>
  <div class="app-shell">
    <aside class="app-aside" :class="{ collapsed: menuCollapsed }">
      <div class="brand">
        <div class="logo">锦</div>
        <div v-if="!menuCollapsed" class="brand-text">
          <div class="t1">门店台账</div>
          <div class="t2">STORE LEDGER</div>
        </div>
      </div>
      <SideMenu :collapsed="menuCollapsed" />
      <div v-if="!menuCollapsed" class="nav-footer">
        <div>UI 原型 v1.0 · 基于 PRD v1.2</div>
        <div>设计：数字人设计组</div>
      </div>
    </aside>

    <div class="app-body">
      <header class="app-topbar">
        <div class="header-left">
          <button
            class="icon-btn"
            type="button"
            :aria-label="menuCollapsed ? '展开菜单' : '收起菜单'"
            @click="menuCollapsed = !menuCollapsed"
          >
            <el-icon :size="16"><Expand v-if="menuCollapsed" /><Fold v-else /></el-icon>
          </button>
          <div class="crumb">
            <span>门店台账管理系统</span>
            <span class="sep">/</span>
            <b>{{ pageTitle }}</b>
          </div>
        </div>
        <TopBar v-model:dark="isDark" />
      </header>

      <main class="app-main">
        <div v-if="dataScopeDesc" class="data-scope-tip">
          <el-icon :size="13"><InfoFilled /></el-icon>
          {{ dataScopeDesc }}
        </div>
        <router-view />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  height: 100%;
  overflow: hidden;
}

/* —— 侧栏：navy 渐变 + 顶部金色描线（DESIGN.md §4.2 / tokens gradientSidebar） —— */
.app-aside {
  width: var(--sidebar-w);
  flex: none;
  display: flex;
  flex-direction: column;
  background: var(--gradient-sidebar);
  color: #b8cadc;
  position: relative;
  transition: width var(--d2) var(--ease);
  overflow: hidden;
}
.app-aside::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 6%, var(--gold) 30%, var(--gold) 70%, transparent 94%);
  opacity: 0.85;
  z-index: 1;
}
.app-aside.collapsed {
  width: var(--sidebar-w-collapsed);
}

/* —— 品牌区（原型 .brand） —— */
.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 20px 18px 16px;
  flex: none;
}
.brand .logo {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: linear-gradient(135deg, #1e5fa8, #0c3c74);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 15px;
  box-shadow: inset 0 0 0 1px rgba(231, 184, 101, 0.45), 0 2px 6px rgba(0, 0, 0, 0.3);
  flex: none;
}
.brand-text {
  min-width: 0;
}
.brand .t1 {
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.brand .t2 {
  font-size: 9.5px;
  color: #6e86a3;
  letter-spacing: 0.24em;
  margin-top: 1px;
  white-space: nowrap;
}

/* —— 侧栏底部版本说明（原型 .nav-footer） —— */
.nav-footer {
  flex: none;
  padding: 14px 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 11px;
  color: #5f7893;
  line-height: 1.7;
  white-space: nowrap;
}

/* —— 顶栏（原型 .topbar） —— */
.app-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.app-topbar {
  height: var(--topbar-h);
  flex: none;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-light);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px 0 16px;
  gap: 14px;
  position: relative;
  z-index: 35;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.crumb {
  font-size: 12.5px;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
}
.crumb .sep {
  color: var(--border);
}
.crumb b {
  color: var(--text-title);
  font-weight: 650;
  font-size: 13px;
}
/* 顶栏方形图标按钮（与通知/主题按钮同款，原型 .icon-btn） */
.icon-btn {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-light);
  background: var(--bg-surface);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--text-body);
  padding: 0;
  transition: background var(--d1), border-color var(--d1), color var(--d1);
}
.icon-btn:hover {
  background: var(--bg-subtle);
  border-color: var(--border);
  color: var(--text-title);
}

/* —— 内容区 —— */
.app-main {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px 28px;
  background: var(--bg-page);
}
.data-scope-tip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-muted);
  font-size: 12px;
  margin-bottom: 12px;
}

/* 窄屏：侧栏抽屉化（原型 <1080px 断点） */
@media (max-width: 1080px) {
  .app-aside {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 40;
    box-shadow: var(--shadow-3);
  }
  .app-aside.collapsed {
    width: 0;
    box-shadow: none;
  }
}
</style>
