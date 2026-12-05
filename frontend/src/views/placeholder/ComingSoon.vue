<script setup lang="ts">
/** 占位页：FE 后续迭代交付的页面统一挂此占位（路由与权限已接通，仅视图未实现） */
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <div class="page-card placeholder">
    <el-empty :description="`「${route.meta.title}」页面按 WBS 后续迭代交付（路由与权限元数据已接通）`">
      <template #image>
        <el-icon :size="64" color="var(--text-muted)"><Box /></el-icon>
      </template>
    </el-empty>
  </div>
</template>

<style scoped>
.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
}
</style>
