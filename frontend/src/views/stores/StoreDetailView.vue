<script setup lang="ts">
/**
 * 门店详情（FE1-06 + FE2-05 首版）：档案字段、合规标记、状态流转操作。
 * 状态机消费 9.1 status-options（合法目标/路由/前置），提交走 9.2；
 * 40906/40907 按 data 附加结构渲染（规范 §3.3），40305 已关闭只读。
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import NovaDialog from '@/components/nova/NovaDialog.vue'
import { novaToast } from '@/components/nova/toast'
import { getStoreDetail, getStoreStatusOptions, createStoreStatusTransition, listLifecycleEvents } from '@/api/endpoints.gen'
import type { StoreDetail, LifecycleEvent } from '@/api/types.gen'
import { ApiError } from '@/api/types'

const route = useRoute()
const router = useRouter()
const storeCode = computed(() => String(route.params.code ?? ''))

const loading = ref(false)
const loadError = ref('')
const detail = ref<StoreDetail | null>(null)
const statusOptions = ref<{ to_status?: string; route?: 'DIRECT' | 'APPROVAL'; required_role?: string; preconditions_met?: boolean; missing_items?: string[] }[]>([])
const events = ref<LifecycleEvent[]>([])

const transitionVisible = ref(false)
const transitionSubmitting = ref(false)
const transitionForm = ref<{ to_status: string; reason: string; effective_date: string }>({ to_status: '', reason: '', effective_date: '' })
/** 40906/40907 的 data 附加结构（页面渲染，不重复弹 toast） */
const transitionError = ref<{ allowed_targets?: string[]; missing_items?: { item: string; reason: string }[] } | null>(null)
const transitionFieldErrors = ref<{ field: string; reason: string }[]>([])
const transitionFormRef = ref<FormInstance>()
/** 失焦校验 + 提交全量校验（规范 §4.5）；服务端 40001 字段错误仍经 :error 渲染 */
const transitionRules: FormRules = {
  to_status: [{ required: true, message: '请选择目标状态', trigger: ['change', 'blur'] }],
  effective_date: [{ required: true, message: '请选择生效日期', trigger: ['change', 'blur'] }],
  reason: [{ required: true, message: '请填写变更原因', trigger: 'blur' }],
}
/** 打开时快照，用于脏表单关闭二次确认（规范 §4.5） */
let transitionSnapshot = ''
const transitionDirty = computed(() => JSON.stringify(transitionForm.value) !== transitionSnapshot)
watch(transitionVisible, (open) => {
  if (open) nextTick(() => transitionFormRef.value?.clearValidate())
})

const MODE_LABELS: Record<string, string> = { DIRECT: '直营', FRANCHISE: '加盟', MANAGED: '管理输出' }
const STATUS_LABELS: Record<string, string> = {
  PREPARING: '筹建中',
  PENDING_OPEN: '待开业',
  OPEN: '营业中',
  RENOVATING: '改造中',
  SUSPENDED: '停业中',
  CLOSING: '关闭中',
  CLOSED: '已关闭',
  TERMINATED: '已终止',
}
/** 语义胶囊色（HOTE-4 令牌，与列表页一致） */
const STATUS_PILL: Record<string, string> = {
  OPEN: 'green',
  PENDING_OPEN: 'violet',
  PREPARING: 'gray',
  RENOVATING: 'blue',
  SUSPENDED: 'amber',
  CLOSING: 'amber',
  CLOSED: 'gray',
  TERMINATED: 'gray',
}

const isClosedOrTerminated = computed(() => detail.value?.status === 'CLOSED' || detail.value?.status === 'TERMINATED')

const selectedTarget = computed(() => statusOptions.value.find((t) => t.to_status === transitionForm.value.to_status))

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    detail.value = await getStoreDetail({ path: { code: storeCode.value } })
    await Promise.all([loadOptions(), loadEvents()])
  } catch (e) {
    if (e instanceof ApiError) {
      // 40302/40101 已全局处置；40401 提示后引导返回列表
      loadError.value = e.code === 40401 ? `门店 ${storeCode.value} 不存在或已删除` : '详情加载失败'
    } else loadError.value = '详情加载失败'
  } finally {
    loading.value = false
  }
}

async function loadOptions() {
  try {
    const res = await getStoreStatusOptions({ path: { code: storeCode.value } })
    statusOptions.value = res.targets ?? []
  } catch {
    statusOptions.value = []
  }
}

async function loadEvents() {
  try {
    const res = await listLifecycleEvents({ path: { code: storeCode.value }, query: { page: 1, size: 20 } })
    events.value = (res.list ?? []) as LifecycleEvent[]
  } catch {
    events.value = []
  }
}

function openTransition() {
  transitionForm.value = { to_status: '', reason: '', effective_date: new Date().toISOString().slice(0, 10) }
  transitionSnapshot = JSON.stringify(transitionForm.value)
  transitionError.value = null
  transitionFieldErrors.value = []
  transitionVisible.value = true
}

async function submitTransition() {
  // 提交时全量校验（规范 §4.5），未通过保持弹窗
  const valid = await transitionFormRef.value?.validate().catch(() => false)
  if (valid === false) return
  transitionError.value = null
  transitionFieldErrors.value = []
  transitionSubmitting.value = true
  try {
    const res = await createStoreStatusTransition({
      path: { code: storeCode.value },
      body: {
        to_status: transitionForm.value.to_status as never,
        reason: transitionForm.value.reason,
        effective_date: transitionForm.value.effective_date,
      },
    })
    transitionVisible.value = false
    novaToast.success(res.version ? `流转已受理，门店版本 → v${res.version}` : '流转已受理')
    await load()
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.code === 40001) transitionFieldErrors.value = e.fieldErrors
      else if (e.code === 40906) transitionError.value = { allowed_targets: e.allowedTargets }
      else if (e.code === 40907) transitionError.value = { missing_items: e.missingItems }
      // 40301/40302/40304/40305 已由 http 层提示原文；APPROVAL 路由提示由后端 message 承载
    }
  } finally {
    transitionSubmitting.value = false
  }
}

function isMasked(v: unknown) {
  return v === '***'
}

function fmtTime(iso?: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}

onMounted(load)
</script>

<template>
  <div v-loading="loading" class="store-detail">
    <el-alert v-if="loadError" :title="loadError" type="error" show-icon>
      <el-button size="small" @click="router.push({ name: 'store-list' })">返回列表</el-button>
    </el-alert>

    <template v-if="detail">
      <div class="page-card head-card">
        <div class="head-row">
          <div class="head-title">
            <h1>{{ detail.name }}</h1>
            <span class="pill" :class="STATUS_PILL[detail.status ?? ''] ?? 'gray'">
              <span class="dot" />{{ STATUS_LABELS[detail.status ?? ''] ?? detail.status }}
            </span>
            <code class="mono">{{ detail.code }}</code>
            <span class="pill gray">v{{ detail.version }}</span>
            <span v-if="isClosedOrTerminated" class="pill red">已关闭只读（历史字段不可改）</span>
          </div>
          <div>
            <el-button v-permission.disable="'status:transition'" type="primary" :disabled="isClosedOrTerminated || !statusOptions.length" @click="openTransition">
              状态流转
            </el-button>
          </div>
        </div>

        <el-descriptions :column="3" border size="small" class="desc">
          <el-descriptions-item label="品牌编码">{{ detail.brand_code }}</el-descriptions-item>
          <el-descriptions-item label="经营模式">{{ MODE_LABELS[detail.business_mode ?? ''] ?? detail.business_mode }}</el-descriptions-item>
          <el-descriptions-item label="客房数">{{ detail.room_count }}</el-descriptions-item>
          <el-descriptions-item label="省市区">{{ detail.province }} {{ detail.city }} {{ detail.district }}</el-descriptions-item>
          <el-descriptions-item label="详细地址" :span="2">{{ detail.address }}</el-descriptions-item>
          <el-descriptions-item label="组织路径" :span="2">{{ detail.org_path }}</el-descriptions-item>
          <el-descriptions-item label="管理公司">{{ detail.management_company }}</el-descriptions-item>
          <el-descriptions-item label="店长">{{ detail.manager_name || '—' }}</el-descriptions-item>
          <el-descriptions-item label="店长电话">
            <span :class="{ 'masked-text': isMasked(detail.manager_phone) }">{{ detail.manager_phone }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="开业日期">{{ detail.opening_date || '未开业' }}</el-descriptions-item>
          <el-descriptions-item label="曾用名">{{ detail.former_names?.length ? detail.former_names.join('、') : '—' }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ fmtTime(detail.updated_at) }}</el-descriptions-item>
        </el-descriptions>

        <div v-if="detail.compliance_tags?.length" class="tag-block">
          <span v-for="t in detail.compliance_tags" :key="t.code" class="pill red"><span class="dot" />{{ t.label }}</span>
        </div>
      </div>

      <el-row :gutter="16">
        <el-col :span="14">
          <div class="page-card">
            <h3 class="card-title">生命周期事件</h3>
            <el-empty v-if="!events.length" description="暂无事件（已关闭门店仍可追加备注类事件）" :image-size="60" />
            <el-timeline v-else class="event-timeline">
              <el-timeline-item v-for="ev in events" :key="ev.id" :timestamp="fmtTime(ev.occurred_at)" placement="top">
                <div class="event-line">
                  <span class="pill" :class="ev.type === 'STATUS_CHANGE' ? 'blue' : 'gray'">
                    {{ ev.type === 'STATUS_CHANGE' ? '状态变更' : '备注' }}
                  </span>
                  <span v-if="ev.from_status || ev.to_status" class="event-status">
                    {{ STATUS_LABELS[ev.from_status ?? ''] ?? ev.from_status }} → {{ STATUS_LABELS[ev.to_status ?? ''] ?? ev.to_status }}
                  </span>
                </div>
                <div class="event-content">{{ ev.content }}</div>
                <div class="event-operator">{{ ev.operator?.name }} · 生效 {{ ev.effective_date }}</div>
              </el-timeline-item>
            </el-timeline>
          </div>
        </el-col>

        <el-col :span="10">
          <div class="page-card">
            <h3 class="card-title">合法流转目标（9.1 配置，PRD 4.5 状态机）</h3>
            <el-empty v-if="!statusOptions.length" description="当前状态无合法流转（终态）" :image-size="60" />
            <div v-for="t in statusOptions" :key="t.to_status" class="option-row">
              <span class="pill" :class="STATUS_PILL[t.to_status ?? ''] ?? 'gray'">
                <span class="dot" />{{ STATUS_LABELS[t.to_status ?? ''] ?? t.to_status }}
              </span>
              <span class="pill" :class="t.route === 'DIRECT' ? 'green' : 'amber'">
                {{ t.route === 'DIRECT' ? '直接流转' : '需审批（生成变更单）' }}
              </span>
              <span class="option-role">需角色：{{ t.required_role }}</span>
              <el-tooltip v-if="!t.preconditions_met" :content="(t.missing_items ?? []).join('；')" placement="top">
                <span class="pill red">前置未满足</span>
              </el-tooltip>
              <span v-else class="pill green">前置满足</span>
            </div>
            <p class="option-note">店长角色不可执行状态流转（PRD 4.5 规则 2）；按钮按权限元数据自动置灰</p>
          </div>
        </el-col>
      </el-row>
    </template>

    <!-- 状态流转弹窗（Nova 表单弹窗：560px、label 在上、提交 loading、遮罩不关闭） -->
    <NovaDialog
      v-model="transitionVisible"
      title="门店状态流转"
      type="form"
      confirm-text="提交"
      :loading="transitionSubmitting"
      :confirm-disabled="!transitionForm.to_status"
      :dirty="transitionDirty"
      @confirm="submitTransition"
    >
      <el-form ref="transitionFormRef" :model="transitionForm" :rules="transitionRules" label-position="top" :disabled="transitionSubmitting">
        <el-form-item label="目标状态" prop="to_status" :error="transitionFieldErrors.find((e) => e.field === 'to_status')?.reason">
          <el-select v-model="transitionForm.to_status" placeholder="选择合法目标" style="width: 100%">
            <el-option
              v-for="t in statusOptions"
              :key="t.to_status"
              :value="t.to_status!"
              :label="`${STATUS_LABELS[t.to_status ?? ''] ?? t.to_status}（${t.route === 'DIRECT' ? '直接' : '需审批'}）`"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="生效日期" prop="effective_date" :error="transitionFieldErrors.find((e) => e.field === 'effective_date')?.reason">
          <el-date-picker v-model="transitionForm.effective_date" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
        </el-form-item>
        <el-form-item label="变更原因" prop="reason" :error="transitionFieldErrors.find((e) => e.field === 'reason')?.reason">
          <el-input v-model="transitionForm.reason" type="textarea" :rows="3" placeholder="必填，留痕" />
        </el-form-item>
      </el-form>

      <el-alert
        v-if="transitionError?.allowed_targets?.length"
        type="error"
        :closable="false"
        title="当前状态不允许该流转（40906）"
        :description="`合法目标：${transitionError.allowed_targets.map((s) => STATUS_LABELS[s] ?? s).join('、')}`"
        show-icon
      />
      <el-alert
        v-if="transitionError?.missing_items?.length"
        type="warning"
        :closable="false"
        title="前置条件未满足（40907）"
        show-icon
      >
        <div v-for="m in transitionError.missing_items" :key="m.item">· {{ m.item }}：{{ m.reason }}</div>
      </el-alert>
      <el-alert
        v-if="selectedTarget?.route === 'APPROVAL'"
        type="info"
        :closable="false"
        title="该流转需审批：提交后生成变更单，由审批人生效（APPROVAL 路由）"
        show-icon
      />

    </NovaDialog>
  </div>
</template>

<style scoped>
.head-card {
  margin-bottom: 16px;
  border-top: 2px solid var(--gold);
}
.head-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 14px;
}
.head-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.head-title h1 {
  margin: 0;
  font-size: 21px;
  letter-spacing: -0.02em;
  color: var(--text-title);
}
.desc {
  margin-bottom: 8px;
}
.tag-block {
  margin-top: 8px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.card-title {
  margin: 0 0 14px;
  font-size: 14px;
  font-weight: 650;
}
.event-timeline :deep(.el-timeline-item__timestamp) {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--text-muted);
}
.event-line {
  display: flex;
  align-items: center;
  gap: 6px;
}
.event-status {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-title);
}
.event-content {
  font-size: 13px;
  color: var(--text-body);
  margin-top: 2px;
}
.event-operator {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 2px;
}
.option-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}
.option-role {
  color: var(--text-muted);
  font-size: 12px;
}
.option-note {
  color: var(--text-muted);
  font-size: 12px;
  margin: 8px 0 0;
}
</style>
