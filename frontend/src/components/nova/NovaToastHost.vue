<script setup lang="ts">
/**
 * Nova Toast 渲染宿主（HOTE-25 规范 §4.1）：顶部居中距顶 24px、堆叠间距 12px、
 * 四态图标、可手动关闭、hover 暂停计时。队列与计时由 toast.ts 单例管理。
 */
import { Close, SuccessFilled, CircleCloseFilled, WarningFilled, InfoFilled } from '@element-plus/icons-vue'
import type { NovaToastItem, NovaToastType } from './toast'

defineProps<{ toasts: NovaToastItem[] }>()
const emit = defineEmits<{
  (e: 'close', id: number): void
  (e: 'pause', id: number): void
  (e: 'resume', id: number): void
}>()

const ICONS: Record<NovaToastType, unknown> = {
  success: SuccessFilled,
  error: CircleCloseFilled,
  warning: WarningFilled,
  info: InfoFilled,
}
</script>

<template>
  <div class="nova-toast-container">
    <TransitionGroup name="nova-toast">
      <div
        v-for="t in toasts"
        :key="t.id"
        class="nova-toast"
        :class="`nova-toast--${t.type}`"
        :role="t.type === 'error' || t.type === 'warning' ? 'alert' : 'status'"
        @mouseenter="emit('pause', t.id)"
        @mouseleave="emit('resume', t.id)"
      >
        <span class="nova-toast__icon" aria-hidden="true">
          <component :is="ICONS[t.type]" />
        </span>
        <span class="nova-toast__message">{{ t.message }}</span>
        <button type="button" class="nova-toast__close" aria-label="关闭" @click="emit('close', t.id)">
          <Close />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>