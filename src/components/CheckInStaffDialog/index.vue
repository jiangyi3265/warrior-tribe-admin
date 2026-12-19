<template>
  <el-dialog v-model="visible" title="核销人员授权" width="520px" style="max-width:94vw" append-to-body :close-on-click-modal="!busy" :show-close="!busy">
    <p>会员：{{ member.nickname || member.realName || '未填写昵称' }}（ID {{ member.memberId }}）</p>
    <p class="help">启用后，该会员重新进入小程序“我的”，即可扫码核销赛事和活动报名。请确认这是工作人员本人的微信会员账号。</p>
    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" />
    <el-skeleton v-if="loading" :rows="2" animated />
    <template v-else-if="ready"><el-form label-width="110px"><el-form-item label="允许扫码核销"><el-switch v-model="enabled" :disabled="busy" active-text="已启用" inactive-text="未启用" /></el-form-item></el-form><p v-if="updated" class="help">最近变更：{{ updated }}</p></template>
    <template #footer><el-button :disabled="busy" @click="visible=false">取消</el-button><el-button v-if="!ready&&!loading" @click="load">重试</el-button><el-button type="primary" :disabled="!ready||loading" :loading="busy" @click="save">保存授权</el-button></template>
  </el-dialog>
</template>
<script setup>
import { getCheckInStaff,setCheckInStaff } from '@/api/warrior/checkin'
const {proxy}=getCurrentInstance()
const visible=ref(false),member=ref({}),enabled=ref(false),loading=ref(false),busy=ref(false),ready=ref(false),error=ref(''),updated=ref('')
let generation=0
async function open(row){member.value=row;visible.value=true;enabled.value=false;updated.value='';await load()}
async function load(){const n=++generation;loading.value=true;ready.value=false;error.value='';try{const {data}=await getCheckInStaff(member.value.memberId);if(n!==generation)return;enabled.value=data.enabled;updated.value=[data.updateBy,data.updateTime].filter(Boolean).join(' · ');ready.value=true}catch(e){if(n===generation)error.value=e.message||'权限加载失败'}finally{if(n===generation)loading.value=false}}
async function save(){if(busy.value||!ready.value)return;busy.value=true;error.value='';try{await setCheckInStaff(member.value.memberId,enabled.value);proxy.$modal.msgSuccess(enabled.value?'已启用核销权限':'已停用核销权限');visible.value=false}catch(e){error.value=e.message||'保存失败'}finally{busy.value=false}}
defineExpose({open})
</script>
<style scoped>.help{color:#606d7c;line-height:1.7;margin:16px 0}</style>
