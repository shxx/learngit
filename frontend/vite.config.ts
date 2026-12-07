import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { mockServerPlugin } from './src/mock/plugin'

// 契约基线：openapi/openapi-v1.0.yaml（v1.0，2026-12-04 M0 冻结）
// Mock 先行：VITE_USE_MOCK=true 时注册契约 Mock 中间件接管 /api/admin 与 /open-api；
// VITE_USE_MOCK=false 时不注册，请求走 Vite proxy 到真实后端（飞书联调必需）。
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const useMock = env.VITE_USE_MOCK !== 'false'
  return {
    plugins: [vue(), ...(useMock ? [mockServerPlugin()] : [])],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5180,
      proxy: {
        // admin-app（本工作区 8082；8080 被 Multica 平台容器占用）
        // 后端实际路径为 /v1/...，需去掉 /api/admin 前缀
        '/api/admin': {
          target: 'http://localhost:8082',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/admin/, ''),
        },
        // open-api 分发网关（本工作区 8083）；后端实际路径为 /v1/...
        '/open-api': {
          target: 'http://localhost:8083',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/open-api/, ''),
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      include: ['tests/**/*.spec.ts'],
    },
  }
})
