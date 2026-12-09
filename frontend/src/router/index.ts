/**
 * 路由静态声明 + 权限元数据消费（FE1-01）。
 *
 * 约束：路由/菜单可见性由后端权限元数据（1.6 GET /auth/permissions 的 routes[]）驱动——
 * 静态声明只提供组件与默认 meta；「是否可见/可达」一律以服务端元数据为准，
 * 前端不硬编码角色判断（WBS FE 全局约束 3）。页面权限码（meta.permission）与服务端 routes[].permission 同源。
 */
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

export interface MenuMeta {
  /** 菜单分组（侧边导航分组标题） */
  group: string
  icon?: string
  order: number
  /** false 时不进菜单（如详情页），但仍受权限路由保护 */
  inMenu?: boolean
}

declare module 'vue-router' {
  interface RouteMeta {
    title: string
    permission: string
    menu?: MenuMeta
    /** 免登录路由（登录页等） */
    public?: boolean
  }
}

const ComingSoon = () => import('@/views/placeholder/ComingSoon.vue')

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/LoginView.vue'),
    meta: { title: '登录', permission: '', public: true },
  },
  {
    // HOTE-14 飞书 OAuth2 回调路由（契约 §6 redirect_uri 指向前端回调页）：匿名可达。
    // 页面内：error=access_denied 纯前端提示；否则 POST {code,state} 给后端 7.2 换登录态。
    path: '/login/feishu/callback',
    name: 'feishu-callback',
    component: () => import('@/views/login/FeishuCallbackView.vue'),
    meta: { title: '飞书登录', permission: '', public: true },
  },
  {
    path: '/',
    component: () => import('@/layout/AppLayout.vue'),
    // 对齐 React 版：根路径重定向到登录页（原 Vue 版为 /dashboard）
    redirect: '/login',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/dashboard/DashboardView.vue'),
        meta: {
          title: '工作台',
          permission: 'dashboard:view',
          menu: { group: '工作台', icon: 'Monitor', order: 1 },
        },
      },
      {
        path: 'stores',
        name: 'store-list',
        component: () => import('@/views/stores/StoreListView.vue'),
        meta: {
          title: '门店档案',
          permission: 'store:list',
          menu: { group: '门店管理', icon: 'OfficeBuilding', order: 10 },
        },
      },
      {
        path: 'stores/:code',
        name: 'store-detail',
        component: () => import('@/views/stores/StoreDetailView.vue'),
        meta: { title: '门店详情', permission: 'store:detail' },
      },
      {
        path: 'licenses',
        name: 'license-list',
        component: ComingSoon,
        meta: {
          title: '证照台账',
          permission: 'license:list',
          menu: { group: '门店管理', icon: 'Postcard', order: 11 },
        },
      },
      {
        path: 'contracts',
        name: 'contract-list',
        component: ComingSoon,
        meta: {
          title: '合同台账',
          permission: 'contract:list',
          menu: { group: '门店管理', icon: 'Notebook', order: 12 },
        },
      },
      {
        path: 'approvals',
        name: 'approval-box',
        component: ComingSoon,
        meta: {
          title: '变更审批',
          permission: 'approval:box',
          menu: { group: '门店管理', icon: 'Checked', order: 13 },
        },
      },
      {
        path: 'imports',
        name: 'import-batch',
        component: ComingSoon,
        meta: {
          title: '批量导入',
          permission: 'import:batch',
          menu: { group: '门店管理', icon: 'UploadFilled', order: 14 },
        },
      },
      {
        path: 'integrations',
        name: 'integration-manage',
        component: ComingSoon,
        meta: {
          title: '主数据接入',
          permission: 'integration:manage',
          menu: { group: '主数据分发', icon: 'Connection', order: 20 },
        },
      },
      {
        path: 'migration',
        name: 'migration-manage',
        component: ComingSoon,
        meta: {
          title: '历史迁移',
          permission: 'migration:manage',
          menu: { group: '历史迁移', icon: 'Box', order: 30 },
        },
      },
      {
        path: 'orgs',
        name: 'org-manage',
        component: ComingSoon,
        meta: {
          title: '组织与人事',
          permission: 'org:manage',
          menu: { group: '系统配置', icon: 'Share', order: 40 },
        },
      },
      {
        path: 'dicts',
        name: 'dict-manage',
        component: ComingSoon,
        meta: {
          title: '字典管理',
          permission: 'dict:manage',
          menu: { group: '系统配置', icon: 'Collection', order: 41 },
        },
      },
      {
        path: 'accounts',
        name: 'account-manage',
        component: ComingSoon,
        meta: {
          title: '权限与账号',
          permission: 'account:manage',
          menu: { group: '系统配置', icon: 'User', order: 42 },
        },
      },
      {
        path: 'audit-logs',
        name: 'audit-log',
        component: ComingSoon,
        meta: {
          title: '操作日志',
          permission: 'audit:log',
          menu: { group: '审计', icon: 'Document', order: 50 },
        },
      },
    ],
  },
  {
    // 工作台占位页（React src/pages/workbench 的 Vue 版）：保留路由，登录成功默认已改为 /dashboard
    path: '/workbench',
    name: 'workbench',
    component: () => import('@/views/workbench/WorkbenchView.vue'),
    meta: { title: '工作台', permission: '', public: true },
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('@/views/error/ForbiddenView.vue'),
    meta: { title: '无权限', permission: '', public: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/error/NotFoundView.vue'),
    meta: { title: '页面不存在', permission: '', public: true },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

/**
 * 全局守卫：
 * 1) 未登录 → 登录页（记录回跳目标）；
 * 2) 已登录但权限元数据未加载 → 拉取 1.6；
 * 3) 路由可达性以服务端 routes[].name 为准：元数据不含该路由 → 403；
 * 4) 401/403 段错误由 http 层统一处置，这里只做「元数据驱动」的静态判定。
 */
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (to.meta.public) return true
  if (!auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  try {
    await auth.ensurePermissions()
  } catch {
    // 拉取权限失败（如 40101）已由 http 层处置；此处中止导航避免白屏
    return false
  }
  const name = typeof to.name === 'string' ? to.name : ''
  if (name && !auth.hasRoute(name)) {
    return { name: 'forbidden', query: { from: to.fullPath } }
  }
  return true
})

export default router
