/**
 * SideMenu 菜单推导测试：菜单只由 meta.menu 驱动，无 meta.menu 的权限路由
 * （如门店详情 store-detail）应被排除，且推导过程不得崩溃
 * （回归：TypeError: Cannot read properties of undefined (reading 'group')）。
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import SideMenu from '@/layout/components/SideMenu.vue'
import { routes } from '@/router'
import { useAuthStore, type PermissionMetadata } from '@/stores/auth'

/** 服务端 1.6 元数据（admin 场景）：刻意包含无 meta.menu 的 store-detail */
const ADMIN_PERMISSIONS = {
  routes: [
    { path: '/dashboard', name: 'dashboard', permission: 'dashboard:view' },
    { path: '/stores', name: 'store-list', permission: 'store:list' },
    { path: '/stores/:code', name: 'store-detail', permission: 'store:detail' },
  ],
  buttons: [],
  data_scope: { type: 'ALL', org_ids: [] },
  field_permissions: {},
  roles: ['HQ_ADMIN'],
} as unknown as PermissionMetadata

describe('SideMenu 菜单推导', () => {
  it('仅收录带 meta.menu 的权限路由，menu-less 路由被排除且不崩溃', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes })
    router.push('/dashboard')
    await router.isReady()

    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.permissions = ADMIN_PERMISSIONS

    // 修复前：menuItems 计算在 store-detail（无 meta.menu）上读 menu.group 抛 TypeError
    const wrapper = mount(SideMenu, {
      props: { collapsed: false },
      global: {
        plugins: [router, pinia],
        stubs: { 'el-scrollbar': true, 'el-menu': true, 'el-menu-item': true, 'el-icon': true },
      },
    })

    const menuItems = (wrapper.vm as unknown as { menuItems: { name: string; group: string }[] }).menuItems
    expect(menuItems.map((i) => i.name)).toEqual(['dashboard', 'store-list'])
    expect(menuItems.every((i) => typeof i.group === 'string' && i.group.length > 0)).toBe(true)
  })
})
