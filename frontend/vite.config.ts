import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { mockServerPlugin } from './src/mock/plugin'

// 契约基线：openapi/openapi-v1.0.yaml（v1.0，2026-12-04 M0 冻结）
// Mock 先行：VITE_USE_MOCK=true 时由契约驱动的 Mock 中间件接管 /api/admin 与 /open-api 请求
export default defineConfig(({ mode }) => ({
  plugins: [vue(), mockServerPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5180,
    proxy: {
      // 后端就绪后将 target 切换为 admin-app 网关地址（契约：{{ADMIN_BASE}}/v1）
      '/api/admin': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      // open-api 分发网关（契约：{{OPEN_BASE}}/v1）；本期前端仅主数据接入管理页间接消费
      '/open-api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.spec.ts'],
  },
}))
