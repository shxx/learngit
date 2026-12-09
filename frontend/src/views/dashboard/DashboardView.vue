<script setup lang="ts">
/**
 * 工作台（FE3-03 首版 + HOTE-4 视觉改版）：台账指标带（黄铜金描线）、状态分布、最近动态。
 * 口径按 PRD 1.3（范围总数/临期/合规异常/我的待审批）；数据来自 12.5 契约接口。
 */
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getDashboardSummary } from '@/api/endpoints.gen'
import type { DashboardSummary } from '@/api/types.gen'
import { ApiError } from '@/api/types'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

const loading = ref(true)
const loadError = ref('')
const summary = ref<DashboardSummary | null>(null)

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
const STATUS_ORDER = ['OPEN', 'PENDING_OPEN', 'PREPARING', 'RENOVATING', 'SUSPENDED', 'CLOSING', 'CLOSED', 'TERMINATED']
/** 状态色板（DESIGN.md §2.5 业务状态色表 text 值）：营业中=绿、待开业=蓝、改造中=紫、暂停=琥珀、闭店=橙、终止=红 */
const STATUS_COLORS: Record<string, string> = {
  OPEN: '#15803D',
  PENDING_OPEN: '#1D4ED8',
  PREPARING: '#475569',
  RENOVATING: '#6D28D9',
  SUSPENDED: '#B45309',
  CLOSING: '#C2410C',
  CLOSED: '#64748B',
  TERMINATED: '#DC2626',
}

const statusRows = computed(() => {
  const by = summary.value?.by_status ?? {}
  const total = summary.value?.store_total ?? 0
  return STATUS_ORDER.map((status) => ({
    status,
    label: STATUS_LABELS[status] ?? status,
    count: by[status] ?? 0,
    percent: total > 0 ? Math.round(((by[status] ?? 0) / total) * 100) : 0,
    color: STATUS_COLORS[status] ?? '#94A3B8',
  }))
})

const kpis = computed(() => [
  { key: 'total', label: '门店总数（范围内）', value: summary.value?.store_total ?? 0, unit: '家', icon: 'OfficeBuilding', tone: 'blue', to: 'store-list' },
  { key: 'expiring', label: '临期证照（90 天窗）', value: summary.value?.expiring_licenses ?? 0, unit: '件', icon: 'AlarmClock', tone: 'amber', to: 'license-list' },
  { key: 'abnormal', label: '合规异常门店', value: summary.value?.compliance_abnormal ?? 0, unit: '家', icon: 'WarningFilled', tone: 'red', to: 'store-list' },
  { key: 'pending', label: '我的待审批', value: summary.value?.pending_approvals ?? 0, unit: '单', icon: 'Checked', tone: 'green', to: 'approval-box' },
])

const todayText = computed(() => {
  const d = new Date()
  const week = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} 星期${week}`
})

function fmtNum(v: number) {
  return v.toLocaleString('zh-CN')
}

async function load() {
  loading.value = true
  loadError.value = ''
  // 【演示用途，勿用于生产】mock 演示账号（SH0136/123456）无后端会话，直接展示本地演示数据，
  // 避免对后端发 401 请求触发全局注销；真实登录通道仍走正常接口。
  if (auth.isDemo) {
    summary.value = {
      store_total: 1,
      by_status: { OPEN: 1 },
      expiring_licenses: 0,
      compliance_abnormal: 0,
      pending_approvals: 0,
      recent_activities: [],
    }
    loading.value = false
    return
  }
  try {
    summary.value = await getDashboardSummary()
  } catch (e) {
    if (e instanceof ApiError) loadError.value = e.message
    else loadError.value = '加载失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

function fmtTime(iso?: string) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}

onMounted(load)
</script>

<template>
  <div v-loading="loading" class="dashboard">
    <el-alert v-if="loadError" :title="loadError" type="error" show-icon class="err-alert" @close="loadError = ''" />

    <div class="page-head">
      <div>
        <h1>工作台</h1>
        <div class="sub">
          {{ todayText }}<template v-if="auth.dataScope?.description"> · {{ auth.dataScope.description }}</template>
        </div>
      </div>
    </div>

    <!-- 台账指标带：黄铜金描线 + 大数字（原型 .kpi-band） -->
    <div class="kpi-band">
      <div
        v-for="k in kpis"
        :key="k.key"
        class="kpi-cell"
        role="link"
        tabindex="0"
        @click="k.to && router.push({ name: k.to })"
        @keyup.enter="k.to && router.push({ name: k.to })"
      >
        <div class="kpi-lbl">
          <span class="kpi-icon" :class="k.tone">
            <el-icon :size="14"><component :is="k.icon" /></el-icon>
          </span>
          {{ k.label }}
        </div>
        <div class="kpi-num num">
          {{ fmtNum(k.value) }}<small>{{ k.unit }}</small>
        </div>
      </div>
    </div>

    <el-row :gutter="16">
      <el-col :span="10">
        <div class="page-card">
          <div class="card-head">
            <h3 class="card-title">门店状态分布</h3>
            <span class="card-extra">共 <span class="num">{{ fmtNum(summary?.store_total ?? 0) }}</span> 家</span>
          </div>
          <el-empty v-if="statusRows.every((r) => r.count === 0)" description="范围内暂无门店" :image-size="60" />
          <div v-else class="status-list">
            <div v-for="row in statusRows" :key="row.status" class="status-row">
              <span class="status-label">{{ row.label }}</span>
              <div class="status-track">
                <div class="status-fill" :style="{ width: `${row.percent}%`, background: row.color }" />
              </div>
              <span class="status-count num">{{ row.count }}</span>
            </div>
          </div>
        </div>
      </el-col>

      <el-col :span="14">
        <div class="page-card">
          <div class="card-head">
            <h3 class="card-title">最近动态</h3>
            <span class="card-extra">全量</span>
          </div>
          <el-empty v-if="!summary?.recent_activities?.length" description="暂无动态" :image-size="60" />
          <el-timeline v-else class="activity-timeline">
            <el-timeline-item
              v-for="(a, i) in summary.recent_activities"
              :key="i"
              :timestamp="fmtTime(a.occurred_at)"
              placement="top"
            >
              <span class="activity-store">{{ a.store_name }}（<span class="mono">{{ a.store_code }}</span>）</span>
              <span class="activity-content">{{ a.content }}</span>
            </el-timeline-item>
          </el-timeline>
        </div>
      </el-col>
    </el-row>

    <div class="scope-note">
      当前登录：{{ auth.user?.name }} · 角色 {{ auth.user?.roles?.join('/') || '—' }} · {{ auth.dataScope?.description || '' }}
    </div>
  </div>
</template>

<style scoped>
.err-alert {
  margin-bottom: 12px;
}

/* —— 台账指标带（原型 .kpi-band：黄铜金上边线 + 分列大数字） —— */
.kpi-band {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-top: 2px solid var(--gold);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-1);
  margin-bottom: 16px;
  overflow: hidden;
}
.kpi-cell {
  padding: 16px 20px 18px;
  cursor: pointer;
  transition: background var(--d1);
  outline: none;
  min-width: 0;
}
.kpi-cell + .kpi-cell {
  border-left: 1px solid var(--border-light);
}
.kpi-cell:hover {
  background: var(--bg-subtle);
}
.kpi-lbl {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 550;
  display: flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
}
.kpi-icon {
  width: 22px;
  height: 22px;
  border-radius: var(--radius-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.kpi-icon.blue {
  background: var(--accent-blue-bg);
  color: var(--accent-blue-text);
}
.kpi-icon.amber {
  background: var(--warning-bg);
  color: var(--warning-text);
}
.kpi-icon.red {
  background: var(--error-bg);
  color: var(--error-text);
}
.kpi-icon.green {
  background: var(--success-bg);
  color: var(--success-text);
}
.kpi-num {
  font-size: 27px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-title);
  margin-top: 7px;
}
.kpi-num small {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  margin-left: 4px;
  font-family: var(--font-sans);
}

.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.card-extra {
  font-size: 12px;
  color: var(--text-muted);
}

/* —— 状态分布条（原型：彩色圆角条 + 等宽计数） —— */
.status-list {
  margin-top: 4px;
}
.status-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 13px;
}
.status-row:last-child {
  margin-bottom: 0;
}
.status-label {
  width: 60px;
  font-size: 13px;
  color: var(--text-body);
  flex: none;
}
.status-track {
  flex: 1;
  height: 8px;
  border-radius: 5px;
  background: var(--bg-subtle);
  overflow: hidden;
}
.status-fill {
  height: 100%;
  border-radius: 5px;
  transition: width var(--d3) var(--ease);
}
.status-count {
  width: 44px;
  text-align: right;
  font-weight: 600;
  font-size: 13px;
  color: var(--text-title);
  flex: none;
}

.activity-timeline :deep(.el-timeline-item__timestamp) {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--text-muted);
}
.activity-store {
  font-weight: 600;
  margin-right: 8px;
  color: var(--text-title);
}
.activity-content {
  color: var(--text-body);
}
.scope-note {
  margin-top: 14px;
  color: var(--text-muted);
  font-size: 12px;
}

@media (max-width: 1080px) {
  .kpi-band {
    grid-template-columns: 1fr 1fr;
  }
  .kpi-cell:nth-child(3) {
    border-left: none;
  }
  .kpi-cell:nth-child(n + 3) {
    border-top: 1px solid var(--border-light);
  }
}
@media (max-width: 640px) {
  .kpi-band {
    grid-template-columns: 1fr;
  }
  .kpi-cell + .kpi-cell {
    border-left: none;
    border-top: 1px solid var(--border-light);
  }
}
</style>
