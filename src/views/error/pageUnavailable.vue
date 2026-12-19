<template>
  <div class="app-container page-unavailable" role="alert">
    <h2>页面暂时无法打开</h2>
    <p>页面可能已更新，或加载过程中网络中断。请重新打开后重试。</p>
    <el-link :href="freshUrl" target="_blank" rel="noopener" type="primary">重新打开此页面</el-link>
    <p class="recovery-help">将在新标签页打开，当前页面会保留。</p>
  </div>
</template>
<script setup>
import {freshAdminUrl} from '@/utils/admin-version'
const route=useRoute()
const freshUrl=computed(()=>freshAdminUrl(route.fullPath))
</script>
<style scoped>
.page-unavailable{padding:36px 24px;color:var(--el-text-color-primary)}.page-unavailable h2{font-size:20px;margin:0 0 12px}.page-unavailable p{font-size:14px;line-height:1.8;color:var(--el-text-color-regular);margin:12px 0}.page-unavailable .recovery-help{font-size:12px;color:var(--el-text-color-secondary)}
</style>
