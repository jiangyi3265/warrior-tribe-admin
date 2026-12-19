<template>
  <section class="match-sessions" aria-labelledby="match-session-heading">
    <div class="session-toolbar">
      <div><h3 id="match-session-heading">赛事日期与场次</h3><p>每个场次设置参赛日期、起止时间和组别。用户报名时按组别选择日期与场次，费用按所选场次收取。同一组别请复用完全相同的名称，名称不同会显示为不同报名入口。</p></div>
      <div class="toolbar-actions"><el-button type="primary" plain :disabled="!dates.length" @click="openCopyDays">增加比赛日期</el-button><el-button type="primary" icon="Plus" @click="add()">新增场次</el-button></div>
    </div>
    <div v-if="copyOpen" class="copy-days">
      <h4>将一天的场次复制到其他日期</h4>
      <p class="session-note">组别、时间、费用、名额和报名资料沿用来源场次，复制后可分别修改；已有场次不会被覆盖。</p>
      <div class="copy-fields">
        <label><span>复制来源日期</span><el-select v-model="copySource" aria-label="复制来源日期"><el-option v-for="date in dates" :key="date" :value="date" :label="`${date}（${dateCount(date)} 场）`" /></el-select></label>
        <label><span>新增参赛日期（可多选）</span><el-date-picker v-model="copyDates" type="dates" value-format="YYYY-MM-DD" placeholder="选择一天或多天" :disabled-date="date => formatDate(date) === copySource" /></label>
      </div>
      <p v-if="copyDates?.length && !copyPlan.error" class="copy-summary">将新增 {{ copyPlan.additions.length }} 个场次<span v-if="copyPlan.skipped">，{{ copyPlan.skipped }} 个已有场次自动跳过</span>。<span v-if="rangeExtension">赛事起止日期将一并扩展至 {{ rangeExtension.startDate }} 至 {{ rangeExtension.endDate }}，请同步核对报名截止时间。</span></p>
      <el-alert v-if="copyError" :title="copyError" type="error" :closable="false" show-icon />
      <div class="copy-actions"><el-button type="primary" @click="applyCopyDays">生成场次</el-button><el-button @click="copyOpen=false">取消</el-button><span class="session-note">生成后，点击底部“保存赛事与场次”生效。</span></div>
    </div>
    <el-alert v-if="copySuccess" :title="copySuccess" type="success" show-icon @close="copySuccess=''" />
    <div v-if="rows.length" class="session-dates" aria-label="按参赛日期查看场次">
      <el-button :type="selectedDate ? 'default' : 'primary'" :plain="!selectedDate" :aria-pressed="!selectedDate" @click="selectedDate=''">全部（{{ rows.length }} 场）</el-button>
      <el-button v-for="date in dates" :key="date" :type="selectedDate === date ? 'primary' : 'default'" :plain="selectedDate === date" :aria-pressed="selectedDate === date" @click="selectedDate=date">{{ date }}（{{ dateCount(date) }} 场）</el-button>
    </div>
    <div v-if="!rows.length" class="session-empty">暂未设置场次。点击“新增场次”添加公开组、儿童组、亲子组等日期和时间段；同一组别可添加多个场次。</div>
    <div v-for="{row,index} in visibleRows" :key="row.projectId || row._key" class="session-row" :data-session-index="index" :class="{'session-invalid': invalidRow === index}">
      <div class="session-row-heading">
        <strong>场次 {{ index + 1 }}</strong><span>{{ row.raceDate || '待选日期' }} · 已报名 {{ row.sold || 0 }} 人</span>
        <div class="session-actions"><el-button type="primary" link @click="add(row)">复制新增</el-button><el-button v-if="!row.projectId || canRemove" type="danger" link :disabled="locked(row)" @click="remove(index)">删除场次</el-button></div>
      </div>
      <div class="session-fields">
        <label><span>参赛日期 <em>*</em></span><el-date-picker v-model="row.raceDate" type="date" value-format="YYYY-MM-DD" placeholder="选择参赛日期" :disabled="locked(row)" :disabled-date="disabledDate" @change="dateChanged(row)" /></label>
        <template v-if="!legacy(row)">
          <label><span>开始时间 <em>*</em></span><el-time-picker :model-value="time(row,0)" format="HH:mm" value-format="HH:mm" placeholder="选择开始时间" :disabled="locked(row)" @update:model-value="setTime(row,0,$event)" /></label>
          <label><span>结束时间 <em>*</em></span><el-time-picker :model-value="time(row,1)" format="HH:mm" value-format="HH:mm" placeholder="选择结束时间" :disabled="locked(row)" @update:model-value="setTime(row,1,$event)" /></label>
        </template>
        <div v-else class="legacy-slot"><span>原参赛时段</span><el-input :model-value="row.startSlot" readonly /><el-button v-if="!locked(row)" link type="primary" @click="setTime(row,0,'')">改为起止时间</el-button></div>
        <label><span>组别名称 <em>*</em></span><el-autocomplete v-model="row.projectName" :fetch-suggestions="suggestNames" placeholder="例如：公开组4–6岁、亲子组" maxlength="100" :disabled="locked(row)" @input="changed" @select="changed" /></label>
        <label><span>报名表类型</span><el-select v-model="row.participantType" :disabled="locked(row)" @change="changed"><el-option v-for="(label,key) in participantLabels" :key="key" :label="label" :value="key" /></el-select></label>
        <label><span>场次费用（元）</span><el-input-number v-model="row.price" :min="0" :precision="2" controls-position="right" @change="changed" /></label>
        <label><span>场次名额（0 不限）</span><el-input-number v-model="row.quota" :min="0" :max="10000000" :precision="0" controls-position="right" @change="changed" /></label>
        <label><span>场次状态</span><el-select v-model="row.status" @change="changed"><el-option label="开放报名" value="0" /><el-option label="停止报名" value="1" /></el-select></label>
        <label><span>显示顺序</span><el-input-number v-model="row.sortNo" :min="0" :precision="0" controls-position="right" @change="changed" /></label>
      </div>
      <el-alert v-if="invalidRow === index" :title="validationMessage" type="error" :closable="false" show-icon class="row-error" />
      <p v-if="locked(row)" class="session-note">已有报名，日期、时间、组别名称和报名表类型已锁定；可调整名额或停止新报名。</p>
      <el-collapse class="session-details">
        <el-collapse-item title="年龄要求与报名资料" name="fields">
          <div class="session-fields">
            <label><span>最小年龄（0 不限）</span><el-input-number v-model="row.minAge" :min="0" :max="120" :precision="0" controls-position="right" @change="changed" /></label>
            <label><span>最大年龄（0 不限）</span><el-input-number v-model="row.maxAge" :min="0" :max="120" :precision="0" controls-position="right" @change="changed" /></label>
            <label><span>T恤尺码</span><el-input v-model="row.shirtSizes" placeholder="如：130,140,150；留空不询问" maxlength="255" @input="changed" /></label>
            <label><span>分开填写姓氏与名字</span><el-switch v-model="row.splitName" active-value="1" inactive-value="0" @change="changed" /></label>
            <label><span>常驻城市必填</span><el-switch v-model="row.requireCity" active-value="1" inactive-value="0" @change="changed" /></label>
          </div>
          <p class="session-note">年龄按参赛日期计算。儿童报名填写儿童和监护人资料，亲子报名还需填写监护人证件。</p>
          <el-form-item label="组别图片" class="session-cover"><image-upload v-model="row.cover" :limit="1" @update:model-value="changed" /></el-form-item>
        </el-collapse-item>
      </el-collapse>
    </div>
  </section>
</template>
<script setup>
import { computed, ref, nextTick } from 'vue'
import { parseSlot as parse, sessionIssue, copySessionDays } from './session-days.js'
const props=defineProps({modelValue:{type:Array,default:()=>[]},startDate:String,endDate:String,price:Number,canRemove:Boolean})
const emit=defineEmits(['update:modelValue','remove','extend-range'])
const participantLabels={auto:'按赛事类型',adult:'成人报名',child:'儿童报名',family:'亲子报名'}
const rows=computed(()=>props.modelValue || [])
const locked=row=>Number(row.sold)>0
const selectedDate=ref(''),copyOpen=ref(false),copySource=ref(''),copyDates=ref([]),copyError=ref(''),copySuccess=ref(''),invalidRow=ref(-1),validationMessage=ref('')
const dates=computed(()=>[...new Set(rows.value.map(row=>row.raceDate).filter(Boolean))].sort())
const visibleRows=computed(()=>rows.value.map((row,index)=>({row,index})).filter(({row})=>!selectedDate.value||row.raceDate===selectedDate.value))
const dateCount=date=>rows.value.filter(row=>row.raceDate===date).length
const copyPlan=computed(()=>copySessionDays(rows.value,copySource.value,copyDates.value))
const rangeExtension=computed(()=>{
  if(copyPlan.value.error||!copyPlan.value.additions.length)return null
  const all=[props.startDate,props.endDate,...dates.value,...copyPlan.value.additions.map(row=>row.raceDate)].filter(Boolean).sort()
  const startDate=all[0],endDate=all.at(-1)
  return startDate!==props.startDate||endDate!==props.endDate ? {startDate,endDate} : null
})
function openCopyDays(){copySource.value=selectedDate.value||dates.value[0]||'';copyDates.value=[];copyError.value='';copySuccess.value='';copyOpen.value=true}
function applyCopyDays(){
  const plan=copyPlan.value
  if(plan.error){copyError.value=plan.error;return}
  if(!plan.additions.length){copyError.value='所选日期的场次均已存在，无需重复添加';return}
  if(rangeExtension.value)emit('extend-range',rangeExtension.value)
  emit('update:modelValue',[...rows.value,...plan.additions.map(row=>({...row,_key:crypto.randomUUID()}))])
  selectedDate.value=plan.additions[0].raceDate
  copySuccess.value=`已生成 ${plan.additions.length} 个新场次${plan.skipped ? `，跳过 ${plan.skipped} 个重复场次` : ''}。请点击底部“保存赛事与场次”生效。`
  copyOpen.value=false;invalidRow.value=-1;validationMessage.value=''
}
const legacy=row=>row.projectId && row.startSlot && row._startTime===undefined && !parse(row.startSlot)
const time=(row,i)=>row[i===0?'_startTime':'_endTime'] ?? parse(row.startSlot)?.[i] ?? ''
function setTime(row,i,value){const other=time(row,1-i);row[i===0?'_startTime':'_endTime']=value||'';row[i===0?'_endTime':'_startTime']=other;row.startSlot=`${row._startTime}-${row._endTime}`;changed()}
function suggestNames(query, callback){callback([...new Set(rows.value.map(row=>row.projectName?.trim()).filter(Boolean))].filter(name=>name.includes(query.trim())).map(value=>({value})))}
function changed(){invalidRow.value=-1;validationMessage.value='';emit('update:modelValue',[...rows.value])}
function dateChanged(row){if(selectedDate.value)selectedDate.value=row.raceDate;changed()}
function add(source){
  const row=source?{...source}:{projectName:'',price:props.price||0,quota:0,participantType:'auto',minAge:0,maxAge:0,splitName:'1',requireCity:'1',shirtSizes:'',cover:''}
  Object.assign(row,{projectId:null,_key:Date.now()+'-'+Math.random(),sold:0,raceDate:source?.raceDate||selectedDate.value||rows.value.at(-1)?.raceDate||props.startDate||'',startSlot:'',_startTime:'',_endTime:'',status:'0',sortNo:Math.max(-1,...rows.value.map(row=>Number(row.sortNo)||0))+1})
  emit('update:modelValue',[...rows.value,row])
}
function remove(index){const row=rows.value[index];if(locked(row))return;if(row.projectId)emit('remove',row.projectId);if(dateCount(row.raceDate)===1)selectedDate.value='';invalidRow.value=-1;emit('update:modelValue',rows.value.filter((_,i)=>i!==index))}
const formatDate=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
function disabledDate(date){const day=formatDate(date);return Boolean(props.startDate&&day<props.startDate||props.endDate&&day>props.endDate)}
function validate(){
  const issue=sessionIssue(rows.value,props.startDate,props.endDate)
  invalidRow.value=issue?.index ?? -1;validationMessage.value=issue?.message||''
  if(issue)selectedDate.value=rows.value[issue.index].raceDate||''
  return validationMessage.value
}
async function focusInvalid(){await nextTick();document.querySelector(`[data-session-index="${invalidRow.value}"]`)?.scrollIntoView({block:'center',behavior:'smooth'})}
defineExpose({validate,focusInvalid})
</script>
<style scoped>
.match-sessions{margin:4px 0 24px;border-top:1px solid var(--el-border-color-lighter);padding-top:20px}.session-toolbar{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:16px}.session-toolbar h3{margin:0;font-size:16px;font-weight:600;color:var(--el-text-color-primary)}.session-toolbar p,.session-note{font-size:12px;color:var(--el-text-color-secondary);line-height:1.6;margin:6px 0 0}.session-empty{padding:18px;background:var(--el-fill-color-light);font-size:13px;color:var(--el-text-color-secondary);line-height:1.7}.session-row{padding:16px 0;border-bottom:1px solid var(--el-border-color-lighter)}.session-row-heading{display:flex;align-items:center;gap:16px;margin-bottom:12px;font-size:13px}.session-row-heading>span{color:var(--el-text-color-secondary)}.session-actions{margin-left:auto;display:flex;gap:8px}.session-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 16px}.session-fields label>span,.legacy-slot>span{display:block;font-size:13px;color:var(--el-text-color-regular);margin-bottom:7px}.session-fields em{font-style:normal;color:var(--el-color-danger)}.session-fields :deep(.el-date-editor),.session-fields :deep(.el-input-number),.session-fields :deep(.el-select),.session-fields :deep(.el-autocomplete){width:100%}.legacy-slot{grid-column:span 2}.session-details{margin-top:14px;border-top:0;border-bottom:0}.session-details :deep(.el-collapse-item__header){height:36px;color:var(--el-color-primary)}.session-cover{margin:16px 0 0}.session-cover :deep(.el-form-item__label){justify-content:flex-start}@media(max-width:700px){.session-fields{grid-template-columns:1fr 1fr}.session-toolbar{flex-wrap:wrap}}@media(max-width:440px){.session-fields{grid-template-columns:1fr}.session-row-heading{flex-wrap:wrap}.session-actions{margin-left:0}.legacy-slot{grid-column:auto}}
</style>
<style scoped>
.toolbar-actions{display:flex;gap:8px;flex-shrink:0}.toolbar-actions :deep(.el-button)+.el-button{margin-left:0}.copy-days{padding:18px;margin-bottom:16px;background:var(--el-fill-color-light);border:1px solid var(--el-border-color-lighter);border-radius:6px}.copy-days h4{margin:0 0 6px;font-size:15px}.copy-fields{display:grid;grid-template-columns:1fr 2fr;gap:16px;margin:16px 0}.copy-fields label>span{display:block;margin-bottom:8px;font-size:13px}.copy-fields :deep(.el-date-editor),.copy-fields :deep(.el-select){width:100%}.copy-summary{font-size:13px;line-height:1.7;color:var(--el-text-color-regular)}.copy-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:16px}.copy-actions :deep(.el-button)+.el-button{margin-left:0}.session-dates{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.session-dates :deep(.el-button){margin:0}.session-invalid{background:var(--el-color-danger-light-9);padding:16px;border:1px solid var(--el-color-danger-light-7);border-radius:6px}.row-error{margin-top:14px}@media(max-width:700px){.copy-fields{grid-template-columns:1fr}.toolbar-actions{flex-wrap:wrap}.session-toolbar{flex-direction:column}}
</style>
