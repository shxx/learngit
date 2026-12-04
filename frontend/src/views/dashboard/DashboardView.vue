<script setup lang="ts">
/**
 * 工作台（FE3-03 首版）：KPI 卡片、状态分布、最近动态。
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
const STATUS_COLORS: Record<string, string> = {
  OPEN: '#67c23a',
  PENDING_OPEN: '#409eff',
  PREPARING: '#909399',
  RENOVATING: '#e6a23c',
  SUSPENDED: '#f56c6c',
  CLOSING: '#b88230',
  CLOSED: '#606266',
  TERMINATED: '#303133',
}

const statusRows = computed(() => {
  const by = summary.value?.by_status ?? {}
  const total = summary.value?.store_total ?? 0
  return STATUS_ORDER.map((status) => ({
    status,
    label: STATUS_LABELS[status] ?? status,
    count: by[status] ?? 0,
    percent: total > 0 ? Math.round(((by[status] ?? 0) / total) * 100) : 0,
    color: STATUS_COLORS[status] ?? '#909399',
  }))
})

const kpis = computed(() => [
  { key: 'total', label: '门店总数（范围内）', value: summary.value?.store_total ?? 0, icon: 'OfficeBuilding', color: '#409eff', to: 'store-list' },
  { key: 'expiring', label: '临期证照（90 天窗）', value: summary.value?.expiring_licenses ?? 0, icon: 'AlarmClock', color: '#e6a23c', to: 'license-list' },
  { key: 'abnormal', label: '合规异常门店', value: summary.value?.compliance_abnormal ?? 0, icon: 'WarningFilled', color: '#f56c6c', to: 'store-list' },
  { key: 'pending', label: '我的待审批', value: summary.value?.pending_approvals ?? 0, icon: 'Checked', color: '#67c23a', to: 'approval-box' },
])

async function load() {
  loading.value = true
  loadError.value = ''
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
    <el-alert v-if="loadError" :title="loadError" type="error" show-icon @close="loadError = ''" />

    <div class="kpi-row">
      <div
        v-for="k in kpis"
        :key="k.key"
        class="kpi-card"
        role="link"
        tabindex="0"
        @click="k.to && router.push({ name: k.to })"
        @keyup.enter="k.to && router.push({ name: k.to })"
      >
        <el-icon :size="28" :color="k.color"><component :is="k.icon" /></el-icon>
        <div class="kpi-value">{{ k.value }}</div>
        <div class="kpi-label">{{ k.label }}</div>
      </div>
    </div>

    <el-row :gutter="16">
      <el-col :span="10">
        <div class="page-card">
          <h3 class="card-title">门店状态分布</h3>
          <el-empty v-if="statusRows.every((r) => r.count === 0)" description="范围内暂无门店" :image-size="60" />
          <div v-else class="status-list">
            <div v-for="row in statusRows" :key="row.status" class="status-row">
              <span class="status-label">{{ row.label }}</span>
              <el-progress
                class="status-bar"
                :percentage="row.percent"
                :color="row.color"
                :stroke-width="10"
                :show-text="false"
              />
              <span class="status-count">{{ row.count }}</span>
            </div>
          </div>
        </div>
      </el-col>

      <el-col :span="14">
        <div class="page-card">
          <h3 class="card-title">最近动态</h3>
          <el-empty v-if="!summary?.recent_activities?.length" description="暂无动态" :image-size="60" />
          <el-timeline v-else>
            <el-timeline-item
              v-for="(a, i) in summary.recent_activities"
              :key="i"
              :timestamp="fmtTime(a.occurred_at)"
              placement="top"
            >
              <span class="activity-store">{{ a.store_name }}（{{ a.store_code }}）</span>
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
.kpi-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}
.kpi-card {
  background: #fff;
  border-radius: 8px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  transition: box-shadow 0.2s;
}
.kpi-card:hover {
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
}
.kpi-value {
  font-size: 26px;
  font-weight: 700;
}
.kpi-label {
  color: #909399;
  font-size: 13px;
}
.card-title {
  margin: 0 0 14px;
  font-size: 15px;
}
.status-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
.status-label {
  width: 60px;
  font-size: 13px;
  color: #606266;
  flex-shrink: 0;
}
.status-bar {
  flex: 1;
}
.status-count {
  width: 32px;
  text-align: right;
  font-weight: 600;
}
.activity-store {
  font-weight: 600;
  margin-right: 8px;
}
.activity-content {
  color: #606266;
}
.scope-note {
  margin-top: 14px;
  color: #c0c4cc;
  font-size: 12px;
}
</style>
