<template>
  <section class="activity-sessions">
    <div class="session-toolbar"><div><h3>活动日期与场次</h3><p>添加后，用户需选择日期和时间场次。费用沿用活动费用，名额为 0 表示不限。</p></div><el-button type="primary" plain icon="Plus" @click="add">新增场次</el-button></div>
    <div v-if="!rows.length" class="session-empty">暂未设置分场次，报名将使用活动起止时间。点击“新增场次”设置初级组、亲子组等时间段。</div>
    <div v-for="(row,index) in rows" :key="row.id || row._key" class="session-row">
      <div class="session-row-heading"><strong>场次 {{ index + 1 }}</strong><span>已报名 {{ row.sold || 0 }} 人</span><el-button type="danger" link :disabled="Number(row.sold)>0" @click="remove(index)">删除场次</el-button></div>
      <div class="session-fields">
        <label><span>活动日期 <em>*</em></span><el-date-picker v-model="row.date" type="date" value-format="YYYY-MM-DD" placeholder="选择活动日期" :disabled="Number(row.sold)>0" @change="changed" /></label>
        <label><span>开始时间 <em>*</em></span><el-time-picker v-model="row.startTime" format="HH:mm" value-format="HH:mm" placeholder="选择开始时间" :disabled="Number(row.sold)>0" @change="changed" /></label>
        <label><span>结束时间 <em>*</em></span><el-time-picker v-model="row.endTime" format="HH:mm" value-format="HH:mm" placeholder="选择结束时间" :disabled="Number(row.sold)>0" @change="changed" /></label>
        <label><span>组别 / 场次名称</span><el-input v-model="row.name" placeholder="例如：初级组、亲子组" maxlength="80" :disabled="Number(row.sold)>0" @input="changed" /></label>
        <label><span>场次名额（0 不限）</span><el-input-number v-model="row.quota" :min="0" :max="10000000" :precision="0" controls-position="right" @change="changed" /></label>
        <label><span>场次状态</span><el-select v-model="row.status" @change="changed"><el-option label="开放报名" value="0" /><el-option label="停止报名" value="1" /></el-select></label>
      </div>
      <p v-if="Number(row.sold)>0" class="session-note">已有报名，日期、时间和名称已锁定；可调整名额或停止新报名。</p>
    </div>
  </section>
</template>
<script setup>
import { computed } from 'vue'
const props=defineProps({modelValue:{type:Array,default:()=>[]},startTime:String})
const emit=defineEmits(['update:modelValue'])
const rows=computed(()=>props.modelValue || [])
function changed(){emit('update:modelValue',[...rows.value])}
function add(){emit('update:modelValue',[...rows.value,{_key:Date.now()+'-'+Math.random(),date:rows.value.at(-1)?.date || props.startTime?.slice(0,10) || '',startTime:'',endTime:'',name:'',quota:0,sold:0,status:'0'}])}
function remove(index){emit('update:modelValue',rows.value.filter((_,i)=>i!==index))}
function validate(){
  const seen=new Set()
  for(const [index,row] of rows.value.entries()){
    if(!row.date||!row.startTime||!row.endTime)return `请补全场次 ${index+1} 的日期和起止时间`
    if(row.startTime>=row.endTime)return `场次 ${index+1} 的结束时间必须晚于开始时间`
    const key=[row.date,row.startTime,row.endTime,(row.name||'').trim()].join('|')
    if(seen.has(key))return `场次 ${index+1} 与已有场次重复`
    seen.add(key)
  }
  return ''
}
defineExpose({validate})
</script>
<style scoped>
.activity-sessions{margin:4px 0 24px;border-top:1px solid var(--el-border-color-lighter);padding-top:20px}.session-toolbar{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:16px}.session-toolbar h3{margin:0;font-size:16px;font-weight:600;color:var(--el-text-color-primary)}.session-toolbar p,.session-note{font-size:12px;color:var(--el-text-color-secondary);line-height:1.6;margin:6px 0 0}.session-empty{padding:18px;background:var(--el-fill-color-light);font-size:13px;color:var(--el-text-color-secondary);line-height:1.7}.session-row{padding:16px 0;border-bottom:1px solid var(--el-border-color-lighter)}.session-row-heading{display:flex;align-items:center;gap:16px;margin-bottom:12px;font-size:13px}.session-row-heading span{color:var(--el-text-color-secondary)}.session-row-heading .el-button{margin-left:auto}.session-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 16px}.session-fields label>span{display:block;font-size:13px;color:var(--el-text-color-regular);margin-bottom:7px}.session-fields em{font-style:normal;color:var(--el-color-danger)}.session-fields :deep(.el-date-editor),.session-fields :deep(.el-input-number),.session-fields :deep(.el-select){width:100%}@media(max-width:700px){.session-fields{grid-template-columns:1fr 1fr}.session-toolbar{flex-wrap:wrap}}
</style>
