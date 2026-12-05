# 酒店门店台账管理系统 · Web 前端

B 端内部管理系统（门店店长 / 值班经理 / 集团督导使用）。当前首版交付 **登录页**，工作台为占位页。

## 技术栈

- Vite 5 + React 18 + TypeScript
- Ant Design 5（主题 token 一次集中配置，见 `src/theme.ts`）
- react-router-dom 6

## 本地运行

```bash
npm install
npm run dev       # http://localhost:5173
```

生产构建与预览：

```bash
npm run build     # tsc 类型检查 + vite 构建，产物在 dist/
npm run preview
```

## Mock 登录账号

登录接口当前为前端 mock（`src/services/auth.ts`），接入真实网关时仅需替换该文件实现：

| 账号 | 密码 | 结果 |
| --- | --- | --- |
| `SH0136` | `123456` | 成功，跳转工作台 |
| 其他任意组合 | — | 失败，toast 提示并保留输入 |

## 设计稿

依据 issue HOTE-6 设计师视觉方案与三张渲染图（桌面全貌 / 组件四态 / 移动端）实现。设计 token 集中在两处，改值需同步：

- CSS 变量：`src/styles/global.css`（:root）
- antd 主题：`src/theme.ts`

## 目录结构

```
src/
  main.tsx               入口（ConfigProvider 全局主题 + 路由）
  App.tsx                路由：/login、/workbench
  theme.ts               antd 主题 token
  styles/global.css      :root 设计 token + 基础样式
  services/auth.ts       mock 登录 + 记住账号（localStorage 只存账号）
  pages/login/           登录页（布局、四态、校验、响应式）
  pages/workbench/       工作台占位页
```
