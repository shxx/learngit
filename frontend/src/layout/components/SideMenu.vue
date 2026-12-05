<script setup lang="ts">
/**
 * 侧边菜单：仅渲染服务端权限元数据允许的路由（auth.hasRoute），
 * 分组/图标/排序来自路由 meta.menu —— 前端不硬编码角色判断（WBS FE 全局约束 3）。
 * 视觉（HOTE-4，令牌已迁移 HOTE-10 基线）：海军蓝底 + 分组小标题 + 激活项蓝色胶囊与金色左侧指示条（原型 .nav）。
 */
import { computed } from 'vue'
import { useRoute, useRouter, type RouteRecordRaw } from 'vue-router'
import { routes } from '@/router'
import { useAuthStore } from '@/stores/auth'

defineProps<{ collapsed: boolean }>()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

interface MenuItem {
  name: string
  path: string
  title: string
  icon?: string
  group: string
  order: number
}

const menuItems = computed<MenuItem[]>(() => {
  const root = routes.find((r) => r.path === '/')
  const children = (root?.children ?? []) as RouteRecordRaw[]
  return children
    .filter((r) => !!r.meta?.menu && r.meta.menu.inMenu !== false)
    .filter((r) => typeof r.name === 'string' && auth.hasRoute(r.name as string))
    .map((r) => ({
      name: r.name as string,
      path: `/${String(r.path).replace(/^\//, '')}`,
      title: r.meta!.title,
      icon: r.meta!.menu?.icon,
      group: r.meta!.menu!.group,
      order: r.meta!.menu!.order,
    }))
    .sort((a, b) => a.order - b.order)
})

const groups = computed(() => {
  const map = new Map<string, MenuItem[]>()
  for (const item of menuItems.value) {
    const list = map.get(item.group) ?? []
    list.push(item)
    map.set(item.group, list)
  }
  return [...map.entries()].map(([title, items]) => ({ title, items }))
})

const activeName = computed(() => (typeof route.name === 'string' ? route.name : ''))

function go(item: MenuItem) {
  void router.push({ name: item.name })
}
</script>

<template>
  <el-scrollbar class="side-menu">
    <el-menu
      :default-active="activeName"
      :collapse="collapsed"
      :collapse-transition="false"
      class="nav-menu"
    >
      <template v-for="group in groups" :key="group.title">
        <div v-if="!collapsed" class="menu-group-title">{{ group.title }}</div>
        <el-menu-item v-for="item in group.items" :key="item.name" :index="item.name" @click="go(item)">
          <el-icon v-if="item.icon"><component :is="item.icon" /></el-icon>
          <template #title>{{ item.title }}</template>
        </el-menu-item>
      </template>
    </el-menu>
  </el-scrollbar>
</template>

<style scoped>
.side-menu {
  flex: 1;
  min-height: 0;
}
.nav-menu {
  --el-menu-bg-color: transparent;
  --el-menu-text-color: #b9c9dc;
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.06);
  --el-menu-active-color: #ffffff;
  --el-menu-item-height: 36px;
  border-right: none;
  padding: 4px 12px 16px;
}
.menu-group-title {
  color: #5f7893;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.18em;
  padding: 16px 10px 6px;
  white-space: nowrap;
}
:deep(.el-menu-item) {
  border-radius: var(--radius-sm);
  margin-bottom: 2px;
  font-size: 13.5px;
  position: relative;
  transition: background var(--d1), color var(--d1);
}
:deep(.el-menu-item .el-icon) {
  color: #7e97b5;
  transition: color var(--d1);
}
:deep(.el-menu-item:hover) {
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
}
:deep(.el-menu-item:hover .el-icon) {
  color: #b9d4f0;
}
:deep(.el-menu-item.is-active) {
  background: rgba(37, 99, 235, 0.32);
  color: #fff;
  font-weight: 600;
}
:deep(.el-menu-item.is-active .el-icon) {
  color: #8fc1f2;
}
/* 激活项左侧金色指示条（DESIGN.md §4.2 侧栏选中指示） */
:deep(.el-menu-item.is-active)::before {
  content: '';
  position: absolute;
  left: -12px;
  top: 6px;
  bottom: 6px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--gold);
}
/* 折叠态：隐藏分组标题留下的留白，指示条贴边 */
.side-menu :deep(.el-menu--collapse .el-menu-item)::before {
  left: -8px;
}
</style>
