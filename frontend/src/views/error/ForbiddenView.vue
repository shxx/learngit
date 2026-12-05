<script setup lang="ts">
/** 403：权限元数据不含该路由（服务端元数据驱动，前端不硬编码角色） */
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

async function back() {
  await router.replace({ name: 'dashboard' })
}
</script>

<template>
  <div class="error-page">
    <el-result icon="warning" title="403" sub-title="您没有访问该页面的权限（如角色变更需等待权限收敛 ≤60s）">
      <template #extra>
        <el-button type="primary" @click="back">返回工作台</el-button>
        <el-button v-if="route.query.from" @click="router.back()">返回原页面</el-button>
      </template>
    </el-result>
  </div>
</template>

<style scoped>
.error-page {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-page);
}
</style>
