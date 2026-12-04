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
  <el-popover :visible="visible" placement="bottom-end" :width="360" trigger="manual">
    <template #reference>
      <el-badge :value="unreadCount" :hidden="unreadCount === 0" :max="99">
        <el-button text :aria-label="`通知，${unreadCount} 条未读`" @click="open">
          <el-icon :size="18"><Bell /></el-icon>
        </el-button>
      </el-badge>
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
            <div class="notice-time">{{ fmtTime(n.created_at) }}</div>
          </div>
        </template>
        <el-empty v-else description="暂无通知" :image-size="60" />
      </el-scrollbar>
    </div>
  </el-popover>
</template>

<style scoped>
.notice-panel {
  margin: -9px -12px;
}
.notice-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  font-weight: 600;
  border-bottom: 1px solid #f0f0f0;
}
.notice-item {
  padding: 10px 12px;
  border-bottom: 1px solid #f5f7fa;
  cursor: pointer;
}
.notice-item:hover {
  background: #f5f7fa;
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
}
.notice-content {
  font-size: 12px;
  color: #606266;
  margin: 4px 0;
}
.notice-time {
  font-size: 12px;
  color: #c0c4cc;
}
</style>
