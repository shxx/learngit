<script setup lang="ts">
/**
 * Nova UI 统一弹窗（HOTE-25《弹窗UI与交互设计规范》§3.2/§4）：
 * type 驱动头部图标 / 宽度 / 按钮组合；封装 el-dialog 复用其 focus trap、Esc、焦点归还。
 * 点击确认仅 emit('confirm')，是否关闭由调用方决定（异步提交场景保持弹窗 + loading）。
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { ElDialog, ElButton, ElIcon } from 'element-plus'
import { Close, QuestionFilled, WarningFilled, EditPen, InfoFilled, Bell } from '@element-plus/icons-vue'
import { novaConfirm } from './confirm'

export type NovaDialogType = 'confirm' | 'danger' | 'form' | 'info' | 'alert'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title: string
    type?: NovaDialogType
    /** 不传时按规范 §2.6 取类型默认宽度 */
    width?: string | number
    confirmText?: string
    cancelText?: string
    loading?: boolean
    confirmDisabled?: boolean
    showFooter?: boolean
    /** 点击遮罩是否关闭（=取消）；表单默认 false，其余默认 true */
    maskClosable?: boolean
    /** 表单是否有未保存更改：关闭前二次确认（规范 §4.5） */
    dirty?: boolean
  }>(),
  {
    type: 'form',
    confirmText: '',
    cancelText: '取消',
    loading: false,
    confirmDisabled: false,
    showFooter: true,
    maskClosable: undefined,
    dirty: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()

const DEFAULT_WIDTH: Record<NovaDialogType, string> = {
  confirm: '420px',
  danger: '440px',
  form: '560px',
  info: '560px',
  alert: '420px',
}
const DEFAULT_CONFIRM: Record<NovaDialogType, string> = {
  confirm: '确认',
  danger: '删除',
  form: '提交',
  info: '关闭',
  alert: '我知道了',
}
const TYPE_ICON: Record<NovaDialogType, unknown> = {
  confirm: QuestionFilled,
  danger: WarningFilled,
  form: EditPen,
  info: InfoFilled,
  alert: Bell,
}

const dialogWidth = computed(() => props.width ?? DEFAULT_WIDTH[props.type])
const confirmLabel = computed(() => props.confirmText || DEFAULT_CONFIRM[props.type])
const maskClose = computed(() => props.maskClosable ?? props.type !== 'form')
/** info / alert 仅一个次按钮（规范 §3.1/§4.2） */
const singleAction = computed(() => props.type === 'info' || props.type === 'alert')
const showCancel = computed(() => !singleAction.value)

const bodyRef = ref<HTMLElement | null>(null)
const footerRef = ref<HTMLElement | null>(null)
const closeRef = ref<HTMLButtonElement | null>(null)
let confirmed = false

const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})

function onOpen() {
  confirmed = false
}

/** 焦点落位（规范 §3.1）：表单→第一个输入框；确认→主按钮；危险→取消；其余→关闭按钮 */
function onOpened() {
  let target: HTMLElement | null = null
  if (props.type === 'form') {
    target = bodyRef.value?.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select') ?? null
  } else if (props.type === 'confirm') {
    target = footerRef.value?.querySelector<HTMLElement>('.nova-dialog__confirm') ?? null
  } else if (props.type === 'danger') {
    target = footerRef.value?.querySelector<HTMLElement>('.nova-dialog__cancel') ?? null
  }
  ;(target ?? closeRef.value)?.focus()
}

function onConfirm() {
  confirmed = true
  emit('confirm')
}

let guardPending = false

/** 统一关闭入口：提交中禁止关闭；脏表单先二次确认（规范 §4.5），其余直接关闭 */
async function attemptClose() {
  if (props.loading || guardPending) return
  if (props.type === 'form' && props.dirty) {
    guardPending = true
    const ok = await novaConfirm({
      title: '关闭确认',
      message: '有未保存的更改，确定关闭？',
      type: 'warning',
      confirmText: '关闭',
      cancelText: '继续编辑',
    })
    guardPending = false
    if (!ok) return
  }
  visible.value = false
}

function onCancel() {
  void attemptClose()
}

function onClose() {
  if (!confirmed) emit('cancel')
}

// EP select 对 Esc 无条件 stopPropagation（useSelect），焦点落在下拉框时 el-dialog 收不到 Esc；
// 在 document 捕获阶段兜底（规范 §6：Esc 关闭）。有展开的浮层时让位，Esc 先收起下拉/日期面板。
function onEscCapture(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  const openPopper = Array.from(document.querySelectorAll<HTMLElement>('.el-popper')).some(
    (p) => p.getAttribute('aria-hidden') !== 'true' && p.getClientRects().length > 0,
  )
  // 脏表单二次确认的 MessageBox 在上层时，Esc 先交给它（=继续编辑）
  const openMessageBox = Array.from(document.querySelectorAll<HTMLElement>('.el-message-box')).some(
    (m) => m.getClientRects().length > 0,
  )
  if (openPopper || openMessageBox) return
  e.stopPropagation()
  void attemptClose()
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) document.addEventListener('keydown', onEscCapture, true)
    else document.removeEventListener('keydown', onEscCapture, true)
  },
  { immediate: true },
)
onBeforeUnmount(() => document.removeEventListener('keydown', onEscCapture, true))
</script>

<template>
  <el-dialog
    v-model="visible"
    :width="dialogWidth"
    :class="['nova-dialog', `nova-dialog--${type}`]"
    :close-on-click-modal="maskClose"
    :close-on-press-escape="true"
    :before-close="() => attemptClose()"
    :show-close="false"
    append-to-body
    @open="onOpen"
    @opened="onOpened"
    @close="onClose"
  >
    <template #header="{ titleId, titleClass }">
      <div class="nova-dialog__head">
        <span class="nova-dialog__icon" :class="`is-${type}`" aria-hidden="true">
          <el-icon :size="12"><component :is="TYPE_ICON[type]" /></el-icon>
        </span>
        <h2 :id="titleId" :class="titleClass" class="nova-dialog__title">{{ title }}</h2>
        <button ref="closeRef" type="button" class="nova-dialog__close" aria-label="关闭" @click="onCancel">
          <el-icon :size="16"><Close /></el-icon>
        </button>
      </div>
    </template>

    <div ref="bodyRef">
      <slot />
    </div>

    <template v-if="showFooter" #footer>
      <slot name="footer">
        <div ref="footerRef" class="nova-dialog__footer">
          <el-button v-if="showCancel" class="nova-dialog__cancel" :disabled="loading" @click="onCancel">
            {{ cancelText }}
          </el-button>
          <el-button
            class="nova-dialog__confirm"
            :type="type === 'alert' ? 'default' : 'primary'"
            :loading="loading"
            :disabled="confirmDisabled"
            @click="singleAction ? onCancel() : onConfirm()"
          >
            {{ confirmLabel }}
          </el-button>
        </div>
      </slot>
    </template>
  </el-dialog>
</template>