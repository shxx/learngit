<script setup lang="ts">
/**
 * 门店档案列表（FE1-06）：多条件检索（12.x QRY 契约）、脱敏展示、分页、数据范围提示。
 * 导出（12.3）：敏感列由后端脱敏为 ***，不跳列（AC-12/WBS D-07）；按钮走 v-permission。
 */
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { exportStores, listDictItems, listStores } from '@/api/endpoints.gen'
import type { ListStoresData, DictItem } from '@/api/types.gen'
import { ApiError } from '@/api/types'

const router = useRouter()

const STATUS_OPTIONS = [
  { value: 'PREPARING', label: '筹建中' },
  { value: 'PENDING_OPEN', label: '待开业' },
  { value: 'OPEN', label: '营业中' },
  { value: 'RENOVATING', label: '改造中' },
  { value: 'SUSPENDED', label: '停业中' },
  { value: 'CLOSING', label: '关闭中' },
  { value: 'CLOSED', label: '已关闭' },
  { value: 'TERMINATED', label: '已终止' },
]
const TAG_OPTIONS = [
  { value: 'LICENSE_EXPIRED', label: '证照已过期' },
  { value: 'LICENSE_MISSING', label: '证照缺失' },
  { value: 'LICENSE_RENEWING', label: '换证办理中' },
  { value: 'CONTRACT_EXPIRED_NO_RENEWAL', label: '合同到期未续约' },
]
const MODE_LABELS: Record<string, string> = { DIRECT: '直营', FRANCHISE: '加盟', MANAGED: '管理输出' }
const STATUS_LABELS = Object.fromEntries(STATUS_OPTIONS.map((s) => [s.value, s.label]))
const STATUS_TAG_TYPES: Record<string, string> = {
  OPEN: 'success',
  PENDING_OPEN: 'primary',
  PREPARING: 'info',
  RENOVATING: 'warning',
  SUSPENDED: 'danger',
  CLOSING: 'warning',
  CLOSED: 'info',
  TERMINATED: 'danger',
}

const loading = ref(false)
const list = ref<ListStoresData['list']>([])
const total = ref(0)
const brandOptions = ref<DictItem[]>([])

const filters = reactive({
  keyword: '',
  brand: '',
  business_mode: '',
  status: '',
  compliance_tag: '',
  page: 1,
  size: 20,
})

const dataScopeDesc = ref('')

async function loadBrands() {
  try {
    // 契约 ListDictItemsQuery 仅含 include_disabled；默认返回启用项
    const res = await listDictItems({ path: { type: 'brand' } })
    const data = res as { list?: DictItem[] }
    brandOptions.value = data.list ?? []
  } catch {
    // 字典加载失败不阻塞列表（下拉仅筛选体验）
  }
}

async function load() {
  loading.value = true
  try {
    const res = await listStores({
      query: {
        keyword: filters.keyword.trim() || undefined,
        brand: filters.brand || undefined,
        business_mode: (filters.business_mode || undefined) as never,
        status: (filters.status || undefined) as never,
        compliance_tag: (filters.compliance_tag || undefined) as never,
        page: filters.page,
        size: filters.size,
      },
    })
    list.value = res.list
    total.value = res.total
    dataScopeDesc.value = res.data_scope?.description ?? ''
  } catch (e) {
    // 40301/40302/40101 已全局处置；查询失败保持空态
    if (!(e instanceof ApiError)) console.warn(e)
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function search() {
  filters.page = 1
  void load()
}

function reset() {
  filters.keyword = ''
  filters.brand = ''
  filters.business_mode = ''
  filters.status = ''
  filters.compliance_tag = ''
  search()
}

async function doExport() {
  try {
    const res = await exportStores({ body: { filters: { ...filters, page: undefined, size: undefined } } as never })
    ElMessage.success(`导出任务已受理（单号 ${res.export_id ?? '—'}），敏感列已按权限脱敏输出 ***`)
  } catch (e) {
    // 40301 无权限已由 http 层提示
    if (!(e instanceof ApiError)) console.warn(e)
  }
}

function isMasked(v: unknown) {
  return v === '***'
}

function openDetail(code?: string) {
  if (code) void router.push({ name: 'store-detail', params: { code } })
}

function fmtTime(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}

onMounted(() => {
  void load()
  void loadBrands()
})
</script>

<template>
  <div class="page-card">
    <el-alert v-if="dataScopeDesc" :title="dataScopeDesc" type="info" show-icon :closable="false" class="scope-alert" />

    <el-form inline class="filter-form" @submit.prevent="search">
      <el-form-item label="关键词">
        <el-input v-model="filters.keyword" placeholder="编码/名称/地址" clearable style="width: 200px" @keyup.enter="search" @clear="search" />
      </el-form-item>
      <el-form-item label="品牌">
        <el-select v-model="filters.brand" placeholder="全部" clearable style="width: 140px" @change="search">
          <el-option v-for="b in brandOptions" :key="b.code" :value="b.code" :label="b.name" />
        </el-select>
      </el-form-item>
      <el-form-item label="经营模式">
        <el-select v-model="filters.business_mode" placeholder="全部" clearable style="width: 130px" @change="search">
          <el-option value="DIRECT" label="直营" />
          <el-option value="FRANCHISE" label="加盟" />
          <el-option value="MANAGED" label="管理输出" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="filters.status" placeholder="全部" clearable style="width: 130px" @change="search">
          <el-option v-for="s in STATUS_OPTIONS" :key="s.value" :value="s.value" :label="s.label" />
        </el-select>
      </el-form-item>
      <el-form-item label="合规标记">
        <el-select v-model="filters.compliance_tag" placeholder="全部" clearable style="width: 160px" @change="search">
          <el-option v-for="t in TAG_OPTIONS" :key="t.value" :value="t.value" :label="t.label" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="reset">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="page-toolbar">
      <span class="total-tip">共 {{ total }} 家门店</span>
      <div>
        <el-button v-permission="'store:export'" @click="doExport">
          <el-icon><Download /></el-icon>&nbsp;导出
        </el-button>
        <el-button v-permission="'store:create'" type="primary" disabled title="建档表单 FE1-07 迭代交付">
          <el-icon><Plus /></el-icon>&nbsp;新建门店
        </el-button>
      </div>
    </div>

    <el-table v-loading="loading" :data="list" row-key="code" stripe empty-text="范围内暂无门店数据">
      <el-table-column prop="code" label="主编码" width="90" fixed />
      <el-table-column prop="name" label="门店名称" min-width="150" show-overflow-tooltip />
      <el-table-column prop="city_name" label="城市" width="80" />
      <el-table-column prop="brand_code" label="品牌" width="90" />
      <el-table-column label="经营模式" width="90">
        <template #default="{ row }">{{ MODE_LABELS[row.business_mode] ?? row.business_mode }}</template>
      </el-table-column>
      <el-table-column prop="room_count" label="客房数" width="80" align="right" />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag size="small" :type="STATUS_TAG_TYPES[row.status] ?? 'info'">{{ STATUS_LABELS[row.status] ?? row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="manager_name" label="店长" width="90" />
      <el-table-column label="店长电话" width="130">
        <template #default="{ row }">
          <span :class="{ 'masked-text': isMasked(row.manager_phone) }">{{ row.manager_phone }}</span>
        </template>
      </el-table-column>
      <el-table-column label="合规标记" min-width="170">
        <template #default="{ row }">
          <el-tag v-for="t in row.compliance_tags" :key="t.code" size="small" type="danger" effect="plain" class="tag-gap">
            {{ t.label }}
          </el-tag>
          <span v-if="!row.compliance_tags?.length" class="none-tip">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="version" label="版本" width="70" align="right" />
      <el-table-column label="更新时间" width="160">
        <template #default="{ row }">{{ fmtTime(row.updated_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="90" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row.code)">详情</el-button>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="暂无数据（调整筛选或确认数据范围）" :image-size="80" />
      </template>
    </el-table>

    <el-pagination
      v-model:current-page="filters.page"
      v-model:page-size="filters.size"
      class="pager"
      background
      layout="total, sizes, prev, pager, next, jumper"
      :total="total"
      :page-sizes="[10, 20, 50]"
      @current-change="load"
      @size-change="search"
    />
  </div>
</template>

<style scoped>
.scope-alert {
  margin-bottom: 10px;
}
.filter-form :deep(.el-form-item) {
  margin-bottom: 8px;
}
.total-tip {
  color: #909399;
  font-size: 13px;
}
.tag-gap {
  margin-right: 4px;
}
.none-tip {
  color: #c0c4cc;
}
.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
</style>
