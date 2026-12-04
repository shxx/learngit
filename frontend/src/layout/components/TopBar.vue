<script setup lang="ts">
/**
 * 顶栏：全局搜索（FE2-11）+ 通知面板（FE2-10）+ 账号菜单（注销，AUTH-06）。
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import GlobalSearch from './GlobalSearch.vue'
import NotificationPanel from './NotificationPanel.vue'

const auth = useAuthStore()
const router = useRouter()

const userLabel = computed(() => {
  const u = auth.user
  if (!u) return '未登录'
  return u.name ? `${u.name}` : (u.account ?? '用户')
})
const domainLabel = computed(() => (auth.isExternal ? '外部账号' : '内部账号'))

async function onLogout() {
  try {
    await ElMessageBox.confirm('确定注销当前会话吗？', '注销确认', { type: 'warning', confirmButtonText: '注销', cancelButtonText: '取消' })
  } catch {
    return
  }
  await auth.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <div class="top-bar">
    <GlobalSearch />
    <div class="top-actions">
      <NotificationPanel />
      <el-dropdown trigger="click">
        <span class="user-chip">
          <el-icon><UserFilled /></el-icon>
          <span>{{ userLabel }}</span>
          <el-tag size="small" :type="auth.isExternal ? 'warning' : 'info'" effect="plain">{{ domainLabel }}</el-tag>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item disabled>
              {{ auth.user?.roles?.join(' / ') || '—' }}
            </el-dropdown-item>
            <el-dropdown-item divided @click="onLogout">
              <el-icon><SwitchButton /></el-icon>注销
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<style scoped>
.top-bar {
  display: flex;
  align-items: center;
  gap: 16px;
}
.top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.user-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  color: #303133;
}
.user-chip:hover {
  background: #f5f7fa;
}
</style>
