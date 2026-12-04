<script setup lang="ts">
/**
 * 业务页布局外壳（FE1-01）：侧边菜单（权限元数据过滤）+ 顶栏（全局搜索/通知/账号）+ 内容区。
 */
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import SideMenu from './components/SideMenu.vue'
import TopBar from './components/TopBar.vue'

const auth = useAuthStore()
const route = useRoute()
const menuCollapsed = ref(false)

const pageTitle = computed(() => (route.meta.title as string) ?? '')
const dataScopeDesc = computed(() => auth.dataScope?.description ?? '')
</script>

<template>
  <el-container class="app-layout">
    <el-aside :width="menuCollapsed ? '64px' : '220px'" class="app-aside">
      <div class="app-logo">
        <span v-if="!menuCollapsed">门店台账管理系统</span>
        <span v-else>台账</span>
      </div>
      <SideMenu :collapsed="menuCollapsed" />
    </el-aside>

    <el-container>
      <el-header class="app-header" height="56px">
        <div class="header-left">
          <el-button text @click="menuCollapsed = !menuCollapsed" :aria-label="menuCollapsed ? '展开菜单' : '收起菜单'">
            <el-icon><Expand v-if="menuCollapsed" /><Fold v-else /></el-icon>
          </el-button>
          <span class="page-title">{{ pageTitle }}</span>
        </div>
        <TopBar />
      </el-header>

      <el-main class="app-main">
        <div v-if="dataScopeDesc" class="data-scope-tip">
          <el-icon><InfoFilled /></el-icon>
          {{ dataScopeDesc }}
        </div>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.app-layout {
  height: 100%;
}
.app-aside {
  background: #001529;
  transition: width 0.2s;
  overflow-x: hidden;
}
.app-logo {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 1px;
}
.app-header {
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e4e7ed;
  padding: 0 16px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-title {
  font-size: 16px;
  font-weight: 600;
}
.app-main {
  padding: 16px;
}
.data-scope-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #909399;
  font-size: 12px;
  margin-bottom: 8px;
}
</style>
