<template>
  <el-alert v-if="updated" class="admin-update-notice" type="info" show-icon :closable="false" role="status">
    <template #title>后台已更新，重新打开后可使用最新功能。</template>
    <span>新页面将在另一标签页打开，当前未保存的内容会保留。</span>
    <el-link :href="freshUrl" target="_blank" rel="noopener" type="primary">打开新版后台</el-link>
  </el-alert>
</template>
<script setup>
import {freshAdminUrl} from '@/utils/admin-version'
const route=useRoute(),updated=ref(false)
const freshUrl=computed(()=>freshAdminUrl(route.fullPath))
let timer,checking=false
async function checkVersion(){
  if(!import.meta.env.PROD||checking||document.visibilityState==='hidden')return
  checking=true
  try{
    const response=await fetch(import.meta.env.BASE_URL+'admin-version.json',{cache:'no-store'})
    if(response.ok){const version=await response.json();updated.value=typeof version.buildId==='string'&&version.buildId!==import.meta.env.VITE_ADMIN_BUILD_ID}
  }catch(_){/* An update check must not interrupt work when the network is unavailable. */}
  finally{checking=false}
}
onMounted(()=>{checkVersion();document.addEventListener('visibilitychange',checkVersion);window.addEventListener('focus',checkVersion);timer=setInterval(checkVersion,300000)})
onBeforeUnmount(()=>{clearInterval(timer);document.removeEventListener('visibilitychange',checkVersion);window.removeEventListener('focus',checkVersion)})
</script>
<style scoped>
.admin-update-notice{margin:12px 20px;width:calc(100% - 40px)}.admin-update-notice .el-link{margin-left:12px;vertical-align:baseline}
</style>
