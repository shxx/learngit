/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ADMIN_BASE?: string
  readonly VITE_OPEN_BASE?: string
  /** true 时 dev-server 使用契约 Mock；后端就绪后置 false 联调 */
  readonly VITE_USE_MOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
