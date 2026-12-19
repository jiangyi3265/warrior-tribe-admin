<template>
  <el-dialog :model-value="modelValue" title="赛事用户须知" width="min(820px, 96vw)" append-to-body destroy-on-close :close-on-click-modal="false" :close-on-press-escape="!busy" :show-close="!busy" @update:model-value="$emit('update:modelValue', $event)">
    <div v-loading="loading">
      <el-alert v-if="error" :title="error" type="error" :closable="false" />
      <template v-else-if="loaded">
        <p class="notice-race-title">{{ raceTitle }}</p>
        <p class="notice-help">填写后，用户报名此赛事前会弹出须知。留空不弹出。</p>
        <el-form label-position="top"><el-form-item label="用户须知">
          <editor v-model="content" documents :min-height="260" :read-only="saving" @uploading="uploading=$event" />
        </el-form-item></el-form>
        <p class="notice-help">请填写主办方确认的本赛事正式内容，保存后生效。</p>
      </template>
    </div>
    <template #footer><el-button :disabled="busy" @click="$emit('update:modelValue',false)">取消</el-button><el-button type="primary" :loading="saving" :disabled="!loaded||loading||uploading" @click="save">保存用户须知</el-button></template>
  </el-dialog>
</template>
<script setup>
import {getWtMatch,updateWtMatch} from '@/api/warrior/match'
const props=defineProps({modelValue:Boolean,matchId:[Number,String]})
const emit=defineEmits(['update:modelValue','saved'])
const {proxy}=getCurrentInstance()
const content=ref(''),raceTitle=ref(''),loading=ref(false),loaded=ref(false),saving=ref(false),uploading=ref(false),error=ref('')
const busy=computed(()=>loading.value||saving.value||uploading.value)
let requestId=0
watch(()=>[props.modelValue,props.matchId],async([open,id])=>{
  const request=++requestId
  if(!open||!id)return
  content.value='';raceTitle.value='';error.value='';loaded.value=false;loading.value=true
  try{
    const result=await getWtMatch(id)
    if(request!==requestId)return
    if(!result.data)throw Error('赛事不存在，请刷新列表后重试')
    raceTitle.value=result.data.title;content.value=result.data.signupNotice||'';loaded.value=true
  }catch(e){if(request===requestId)error.value=e.message||'用户须知加载失败，请关闭后重试'}
  finally{if(request===requestId)loading.value=false}
},{immediate:true})
async function save(){
  if(busy.value||!loaded.value)return
  saving.value=true
  try{
    // Submit only the notice; this dialog must not overwrite race details or sessions.
    await updateWtMatch({matchId:props.matchId,signupNotice:content.value})
    proxy.$modal.msgSuccess('用户须知已保存');emit('update:modelValue',false);emit('saved')
  }catch(_){/* Request interceptor shows the error. Keep the editor for retry. */}
  finally{saving.value=false}
}
</script>
<style scoped>
.notice-race-title{font-size:16px;font-weight:600;line-height:1.6;color:var(--el-text-color-primary);margin:0 0 8px}.notice-help{font-size:13px;line-height:1.7;color:var(--el-text-color-secondary);margin:8px 0 16px}
</style>
