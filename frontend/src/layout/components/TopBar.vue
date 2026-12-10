<script setup lang="ts">
/**
 * 顶栏（FE2-10/11 + AUTH-06 + HOTE-4 视觉改版）：全局搜索 + 深色模式切换 + 通知面板 + 账号菜单（注销）。
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { novaConfirm } from '@/components/nova/confirm'
import { useAuthStore } from '@/stores/auth'
import GlobalSearch from './GlobalSearch.vue'
import NotificationPanel from './NotificationPanel.vue'

const props = defineProps<{ dark?: boolean }>()
const emit = defineEmits<{ (e: 'update:dark', v: boolean): void }>()

const auth = useAuthStore()
const router = useRouter()

const userLabel = computed(() => {
  const u = auth.user
  if (!u) return '未登录'
  return u.name ? `${u.name}` : (u.account ?? '用户')
})
const avatarChar = computed(() => userLabel.value.slice(0, 1))
const roleLabel = computed(() => auth.user?.roles?.[0] ?? (auth.isExternal ? '外部账号' : '内部账号'))
const domainLabel = computed(() => (auth.isExternal ? '外部账号' : '内部账号'))

function toggleDark() {
  emit('update:dark', !props.dark)
}

async function onLogout() {
  // Nova 确认弹窗（HOTE-25 §4.3）：动词按钮、取消在前、确认期间主按钮 loading、Esc/遮罩=取消
  await novaConfirm({
    title: '注销确认',
    message: '确定注销当前会话吗？注销后需重新登录才能继续使用系统。',
    type: 'warning',
    confirmText: '注销',
    cancelText: '取消',
    onConfirm: async () => {
      await auth.logout()
      await router.push({ name: 'login' })
    },
  })
}
</script>

<template>
  <div class="top-bar">
    <GlobalSearch />
    <div class="top-actions">
      <button
        class="icon-btn"
        type="button"
        :aria-label="dark ? '切换浅色模式' : '切换深色模式'"
        :title="dark ? '切换浅色模式' : '切换深色模式'"
        @click="toggleDark"
      >
        <el-icon :size="16"><Sunny v-if="dark" /><Moon v-else /></el-icon>
      </button>
      <NotificationPanel />
      <el-dropdown trigger="click">
        <span class="user-chip">
          <span class="avatar">{{ avatarChar }}</span>
          <span class="user-meta">
            <span class="user-name">{{ userLabel }}</span>
            <span class="user-role">{{ roleLabel }}</span>
          </span>
          <el-icon class="chev" :size="12"><ArrowDown /></el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item disabled>
              {{ auth.user?.roles?.join(' / ') || '—' }}（{{ domainLabel }}）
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
  gap: 10px;
}
/* 方形图标按钮（原型 .icon-btn） */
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
.user-chip {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  cursor: pointer;
  padding: 4px 6px 4px 4px;
  border-radius: var(--radius-md);
  outline: none;
}
.user-chip:hover {
  background: var(--bg-subtle);
}
.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3e7bd6, #2453a0);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12.5px;
  font-weight: 600;
  flex: none;
}
.user-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}
.user-name {
  font-size: 13px;
  font-weight: 650;
  color: var(--text-title);
  white-space: nowrap;
}
.user-role {
  font-size: 10.5px;
  color: var(--text-muted);
  white-space: nowrap;
}
.chev {
  color: var(--text-muted);
}
</style>
