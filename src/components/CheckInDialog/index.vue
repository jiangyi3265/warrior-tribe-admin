<template>
  <el-dialog v-model="visible" title="报名核销" width="560px" style="max-width:94vw" append-to-body :close-on-click-modal="!busy" :show-close="!busy">
    <p class="help">支持赛事检录码和活动核销码。扫描或输入后，先核对报名信息再确认。</p>
    <el-form @submit.prevent="lookup">
      <el-form-item label="检录码"><el-input v-model="code" :disabled="busy" maxlength="64" placeholder="输入客户二维码下方的码，或使用扫码枪" @input="clearResult" @keyup.enter="lookup" /></el-form-item>
    </el-form>
    <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon class="notice" />
    <template v-if="result">
      <el-alert v-if="done" title="核销成功，可以让客户入场" type="success" :closable="false" show-icon class="notice" />
      <el-alert v-else-if="!result.canCheckIn" :title="result.reason" type="warning" :closable="false" show-icon class="notice" />
      <el-descriptions :column="1" border>
        <el-descriptions-item label="类型">{{ result.bizType==='signup'?'赛事报名':'活动报名' }}</el-descriptions-item>
        <el-descriptions-item label="赛事 / 活动">{{ result.title }}</el-descriptions-item>
        <el-descriptions-item label="参与人">{{ result.name }}　{{ result.mobile }}</el-descriptions-item>
        <el-descriptions-item label="组别">{{ result.groupName || '—' }}</el-descriptions-item>
        <el-descriptions-item label="日期 / 时间">{{ result.raceDate || '未限定日期' }}　{{ result.startSlot || '' }}</el-descriptions-item>
        <el-descriptions-item label="报名编号">{{ result.signupNo }}</el-descriptions-item>
        <el-descriptions-item v-if="result.checkInTime" label="核销时间">{{ result.checkInTime }}</el-descriptions-item>
      </el-descriptions>
    </template>
    <template #footer><el-button :disabled="busy" @click="visible=false">关闭</el-button><el-button v-if="result?.canCheckIn&&!done" type="success" :loading="busy" @click="confirm">确认核销</el-button><el-button v-else type="primary" :loading="busy" @click="done?reset():lookup()">{{ done?'核销下一位':'查询报名' }}</el-button></template>
  </el-dialog>
</template>
<script setup>
import { previewCheckIn, confirmCheckIn } from '@/api/warrior/checkin'
const emit=defineEmits(['success'])
const visible=ref(false),code=ref(''),result=ref(null),busy=ref(false),done=ref(false),error=ref('')
let verifiedCode=''
function clearResult(){result.value=null;done.value=false;error.value='';verifiedCode=''}
function reset(){code.value='';clearResult()}
function open(){reset();visible.value=true}
async function lookup(){
  if(busy.value)return
  clearResult()
  const value=code.value.trim().toUpperCase()
  if(!/^WT[A-Z0-9]{6,62}$/.test(value)){error.value='请输入客户二维码下方的检录码';return}
  busy.value=true
  try{result.value=(await previewCheckIn({code:value})).data;verifiedCode=value}catch(e){error.value=e.message||'查询失败，请重试'}finally{busy.value=false}
}
async function confirm(){
  if(busy.value||!result.value?.canCheckIn||!verifiedCode)return
  busy.value=true;error.value=''
  try{result.value=(await confirmCheckIn({code:verifiedCode})).data;done.value=true;emit('success')}
  catch(e){result.value=null;verifiedCode='';error.value=e.message||'核销结果未确认，请重新查询，切勿重复放行'}finally{busy.value=false}
}
defineExpose({open})
</script>
<style scoped>.help{margin:0 0 20px;color:#606d7c;line-height:1.7}.notice{margin-bottom:16px}</style>
