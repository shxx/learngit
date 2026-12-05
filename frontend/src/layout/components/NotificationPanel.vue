<script setup lang="ts">
/**
 * 通知铃铛面板（FE2-10 原型「通知面板」）：未读角标 + 列表 + 标记已读；
 * 数据仅来自 13.1/13.2 契约接口。
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { listNotifications, markNotificationRead } from '@/api/endpoints.gen'
import type { Notification } from '@/api/types.gen'

const router = useRouter()
const visible = ref(false)
const loading = ref(false)
const items = ref<Notification[]>([])
const unreadCount = ref(0)

const typeLabel: Record<string, string> = {
  APPROVAL_RESULT: '审批结果',
  EXPIRY_WARN: '临期提醒',
  TIMEOUT_WARN: '超时提醒',
  SYSTEM: '系统',
}

const typeTag = computed(() => (t: string) => (t === 'APPROVAL_RESULT' ? 'primary' : t === 'EXPIRY_WARN' ? 'warning' : t === 'TIMEOUT_WARN' ? 'danger' : 'info'))

async function open() {
  visible.value = !visible.value
  if (visible.value) await load()
}

async function load() {
  loading.value = true
  try {
    const res = await listNotifications({ query: { size: 20, page: 1 } })
    items.value = (res.list ?? []) as Notification[]
    unreadCount.value = res.unread_count ?? 0
  } finally {
    loading.value = false
  }
}

async function markRead(item: Notification) {
  if (item.read || !item.id) return
  const res = await markNotificationRead({ path: { id: item.id } })
  item.read = true
  unreadCount.value = res.unread_count ?? Math.max(0, unreadCount.value - 1)
}

async function goLink(item: Notification) {
  await markRead(item)
  visible.value = false
  if (item.link) await router.push(item.link)
}

function fmtTime(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getMonth() + 1}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<template>
  <el-popover :visible="visible" placement="bottom-end" :width="360" trigger="manual" popper-class="notice-popper">
    <template #reference>
      <span class="bell-wrap">
        <button class="icon-btn" type="button" :aria-label="`通知，${unreadCount} 条未读`" @click="open">
          <el-icon :size="16"><Bell /></el-icon>
          <span v-if="unreadCount > 0" class="badge num">{{ unreadCount > 99 ? '99+' : unreadCount }}</span>
        </button>
      </span>
    </template>

    <div v-loading="loading" class="notice-panel">
      <div class="notice-head">
        <span>通知</span>
        <el-button text size="small" @click="visible = false">关闭</el-button>
      </div>
      <el-scrollbar max-height="360px">
        <template v-if="items.length">
          <div v-for="n in items" :key="n.id" class="notice-item" :class="{ unread: !n.read }" @click="goLink(n)">
            <div class="notice-title">
              <el-tag size="small" :type="typeTag(n.type ?? 'SYSTEM')">{{ typeLabel[n.type ?? 'SYSTEM'] ?? '通知' }}</el-tag>
              <span class="title-text">{{ n.title }}</span>
            </div>
            <div class="notice-content">{{ n.content }}</div>
            <div class="notice-time mono">{{ fmtTime(n.created_at) }}</div>
          </div>
        </template>
        <el-empty v-else description="暂无通知" :image-size="60" />
      </el-scrollbar>
    </div>
  </el-popover>
</template>

<style scoped>
.bell-wrap {
  display: inline-flex;
}
/* 顶栏方形图标按钮（原型 .icon-btn）+ 右上角红色角标 */
.icon-btn {
  position: relative;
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
.badge {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 16px;
  height: 16px;
  border-radius: 9px;
  background: var(--error);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
}
.notice-panel {
  margin: -9px -12px;
}
.notice-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  font-size: 13.5px;
  font-weight: 650;
  color: var(--text-title);
  border-bottom: 1px solid var(--border-light);
}
.notice-item {
  padding: 11px 14px;
  border-bottom: 1px solid var(--border-light);
  cursor: pointer;
  transition: background var(--d1);
}
.notice-item:last-child {
  border-bottom: none;
}
.notice-item:hover {
  background: var(--bg-subtle);
}
.notice-item.unread .title-text {
  font-weight: 600;
}
.notice-title {
  display: flex;
  align-items: center;
  gap: 6px;
}
.title-text {
  font-size: 13px;
  color: var(--text-title);
}
.notice-content {
  font-size: 12px;
  color: var(--text-body);
  margin: 4px 0;
}
.notice-time {
  font-size: 11.5px;
  color: var(--text-muted);
}
</style>
