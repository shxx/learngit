<script setup lang="ts">
/**
 * 全局搜索下拉（FE2-11，原型「顶栏全局搜索」）：跨实体（门店/变更单）≤8 条，
 * 键盘 ↑↓/Enter/Esc；结果只来自 GET /v1/search（BE2-14 契约），前端不本地拼数据。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { globalSearch } from '@/api/endpoints.gen'
import type { SearchResults } from '@/api/types.gen'
import { ApiError } from '@/api/types'

const router = useRouter()

const keyword = ref('')
const results = ref<SearchResults | null>(null)
const searching = ref(false)
const highlighted = ref(0)
const showDropdown = ref(false)
const inputRef = ref<{ focus: () => void; blur: () => void } | null>(null)

interface SearchItem {
  key: string
  icon: string
  title: string
  desc: string
  to: { name: string; params?: Record<string, string>; query?: Record<string, string> }
}

const flatItems = computed<SearchItem[]>(() => {
  const r = results.value
  if (!r) return []
  const items: SearchItem[] = []
  for (const s of r.stores ?? []) {
    items.push({
      key: `store-${s.code}`,
      icon: 'OfficeBuilding',
      title: s.name ?? '',
      desc: `${s.code} · ${s.city_name ?? ''}`,
      to: { name: 'store-detail', params: { code: s.code ?? '' } },
    })
  }
  for (const c of r.change_requests ?? []) {
    items.push({
      key: `cr-${c.id}`,
      icon: 'Checked',
      title: `${c.store_name ?? '变更单'} · ${c.field_set ?? ''}`,
      desc: `变更单 ${c.id} · 状态 ${c.status ?? ''}`,
      to: { name: 'approval-box', query: c.id ? { cr: c.id } : undefined },
    })
  }
  return items.slice(0, 8)
})

let searchTimer: ReturnType<typeof setTimeout> | null = null

function scheduleSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  const kw = keyword.value.trim()
  if (!kw) {
    results.value = null
    showDropdown.value = false
    return
  }
  searchTimer = setTimeout(() => void doSearch(kw), 250)
}

async function doSearch(kw: string) {
  searching.value = true
  try {
    results.value = await globalSearch({ query: { keyword: kw } })
    highlighted.value = 0
    showDropdown.value = true
  } catch (e) {
    // 搜索失败静默收起（全局 toast 已由 http 层统一处置）
    if (!(e instanceof ApiError)) console.warn(e)
    showDropdown.value = false
  } finally {
    searching.value = false
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    showDropdown.value = false
    inputRef.value?.blur()
    return
  }
  if (!flatItems.value.length) return
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    highlighted.value = (highlighted.value + 1) % flatItems.value.length
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    highlighted.value = (highlighted.value - 1 + flatItems.value.length) % flatItems.value.length
  } else if (e.key === 'Enter') {
    e.preventDefault()
    void pick(flatItems.value[highlighted.value]!)
  }
}

async function pick(item: SearchItem) {
  showDropdown.value = false
  keyword.value = ''
  results.value = null
  await router.push(item.to)
}

function onClickOutside(e: MouseEvent) {
  const el = e.target as HTMLElement
  if (!el.closest('.global-search')) showDropdown.value = false
}

onMounted(() => document.addEventListener('click', onClickOutside))
onBeforeUnmount(() => document.removeEventListener('click', onClickOutside))
</script>

<template>
  <div class="global-search">
    <div class="search-box" @click="inputRef?.focus()">
      <el-icon :size="14" class="search-icon"><Search /></el-icon>
      <input
        ref="inputRef"
        v-model="keyword"
        type="text"
        placeholder="搜索门店编码 / 名称 / 证照…"
        @input="scheduleSearch"
        @keydown="onKeydown"
        @focus="flatItems.length && (showDropdown = true)"
      />
      <kbd>⌘K</kbd>
    </div>
    <div v-if="showDropdown && flatItems.length" class="search-dropdown">
      <div
        v-for="(item, i) in flatItems"
        :key="item.key"
        class="search-item"
        :class="{ active: i === highlighted }"
        @mouseenter="highlighted = i"
        @click="pick(item)"
      >
        <el-icon><component :is="item.icon" /></el-icon>
        <div class="item-text">
          <div class="item-title">{{ item.title }}</div>
          <div class="item-desc mono">{{ item.desc }}</div>
        </div>
      </div>
    </div>
    <div v-else-if="showDropdown && keyword.trim()" class="search-dropdown">
      <div class="search-empty">未找到匹配结果</div>
    </div>
  </div>
</template>

<style scoped>
.global-search {
  position: relative;
}
/* 原型 .topbar .search：灰底描边圆角输入框 + 右侧快捷键角标 */
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-subtle);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  padding: 6px 12px;
  width: 250px;
  color: var(--text-muted);
  cursor: text;
  transition: border-color var(--d1), box-shadow var(--d1);
}
.search-box:hover {
  border-color: var(--border);
}
.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: var(--focus-ring);
}
.search-box input {
  border: none;
  background: transparent;
  outline: none;
  font-size: 13px;
  width: 100%;
  color: var(--text-title);
  font-family: var(--font-sans);
}
.search-box input::placeholder {
  color: var(--text-muted);
}
.search-box kbd {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text-muted);
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-bottom-width: 2px;
  border-radius: 4px;
  padding: 1px 5px;
  flex: none;
}
.search-dropdown {
  position: absolute;
  top: 42px;
  left: 0;
  right: 0;
  min-width: 280px;
  background: var(--bg-surface);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-2);
  z-index: 2100;
  overflow: hidden;
}
.search-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 14px;
  cursor: pointer;
  color: var(--text-body);
}
.search-item.active {
  background: var(--bg-selected);
}
.item-text {
  min-width: 0;
}
.item-title {
  font-size: 13px;
  color: var(--text-title);
  font-weight: 550;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.item-desc {
  font-size: 12px;
  color: var(--text-muted);
}
.search-empty {
  padding: 12px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
}
@media (max-width: 1080px) {
  .search-box {
    width: 150px;
  }
  .search-box kbd {
    display: none;
  }
}
</style>
