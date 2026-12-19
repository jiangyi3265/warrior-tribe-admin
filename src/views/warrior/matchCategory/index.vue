<template>
  <div class="app-container match-category-page">
    <el-form :inline="true" :model="query" @submit.prevent="load">
      <el-form-item label="类型名称"><el-input v-model="query.label" placeholder="搜索赛事类型" clearable /></el-form-item>
      <el-form-item label="状态"><el-select v-model="query.status" placeholder="全部状态" clearable style="width:150px"><el-option label="启用" value="0" /><el-option label="停用" value="1" /></el-select></el-form-item>
      <el-form-item><el-button icon="Refresh" @click="load">刷新</el-button></el-form-item>
    </el-form>
    <div class="category-toolbar"><el-button type="primary" plain icon="Plus" v-hasPermi="['warrior:matchCategory:add']" @click="edit()">新增赛事类型</el-button><p>这里的类型同步用于赛事表单和小程序分类。停用后不能用于新赛事，已有赛事与报名记录保留。</p></div>
    <el-alert v-if="loadError" :title="loadError" type="error" show-icon :closable="false" />
    <el-table :data="filtered" v-loading="loading">
      <el-table-column label="类型名称" prop="label" min-width="180" />
      <el-table-column label="默认报名表" min-width="130"><template #default="{row}">{{ participantLabels[row.participantType] }}</template></el-table-column>
      <el-table-column label="排序" prop="sortNo" width="90" />
      <el-table-column label="关联赛事" prop="usedCount" width="110" />
      <el-table-column label="状态" width="100"><template #default="{row}"><el-tag :type="row.status==='0'?'success':'info'">{{ row.status==='0'?'启用':'停用' }}</el-tag></template></el-table-column>
      <el-table-column label="操作" width="170"><template #default="{row}"><el-button link type="primary" icon="Edit" v-hasPermi="['warrior:matchCategory:edit']" @click="edit(row)">修改</el-button><el-button link type="danger" icon="Delete" :disabled="Number(row.usedCount)>0" v-hasPermi="['warrior:matchCategory:remove']" @click="remove(row)">删除</el-button></template></el-table-column>
    </el-table>
    <p class="category-note">有关联赛事的类型可以改名或停用，不能删除。具体场次的成人、儿童或亲子报名表仍可在赛事编辑中设置。</p>
    <el-dialog v-model="open" :title="form.id?'修改赛事类型':'新增赛事类型'" width="min(600px, 94vw)" :close-on-click-modal="false" :show-close="!saving" :close-on-press-escape="!saving" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" :disabled="saving" label-width="110px">
        <el-form-item label="类型名称" prop="label"><el-input v-model="form.label" placeholder="例如：亲子挑战赛" maxlength="30" show-word-limit /></el-form-item>
        <el-form-item label="默认报名表" prop="participantType"><el-select v-model="form.participantType" :disabled="Number(form.usedCount)>0" style="width:100%"><el-option v-for="(label,key) in participantLabels" :key="key" :label="label" :value="key" /></el-select><div class="el-form-item__description">场次选择“按赛事类型”时使用此报名表；已有赛事时该默认值锁定。</div></el-form-item>
        <el-form-item label="显示顺序"><el-input-number v-model="form.sortNo" :min="0" :max="1000000" :precision="0" /><div class="el-form-item__description">数字越小越靠前。</div></el-form-item>
        <el-form-item label="类型图标"><image-upload v-model="form.uploadIcon" :limit="1" /><div class="el-form-item__description">可选；留空沿用默认图标。用于小程序赛事分类入口。</div></el-form-item>
        <el-form-item label="状态" prop="status"><el-radio-group v-model="form.status"><el-radio value="0">启用</el-radio><el-radio value="1">停用</el-radio></el-radio-group></el-form-item>
      </el-form>
      <template #footer><el-button type="primary" :loading="saving" @click="save">保存赛事类型</el-button><el-button :disabled="saving" @click="open=false">取消</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup name="MatchCategory">
import {listMatchCategories,addMatchCategory,updateMatchCategory,removeMatchCategory} from '@/api/warrior/matchCategory'
const {proxy}=getCurrentInstance()
const rows=ref([]),loading=ref(false),loadError=ref(''),open=ref(false),saving=ref(false),formRef=ref(null),form=ref({}),query=reactive({label:'',status:''})
const participantLabels={adult:'成人报名',child:'儿童报名',family:'亲子报名'}
const rules={label:[{required:true,message:'请输入类型名称',trigger:'blur'}],participantType:[{required:true,message:'请选择默认报名表',trigger:'change'}],status:[{required:true,message:'请选择状态',trigger:'change'}]}
const filtered=computed(()=>rows.value.filter(row=>(!query.label||row.label.includes(query.label.trim()))&&(!query.status||row.status===query.status)))
async function load(){if(loading.value)return;loading.value=true;loadError.value='';try{rows.value=(await listMatchCategories()).data||[]}catch(_){loadError.value='赛事类型加载失败，请点击刷新重试'}finally{loading.value=false}}
function edit(row){form.value=row?{...row,uploadIcon:row.icon?.startsWith('/static/')?'':row.icon}:{label:'',participantType:'adult',sortNo:rows.value.length+1,status:'0',uploadIcon:'',usedCount:0};open.value=true;nextTick(()=>formRef.value?.clearValidate())}
async function save(){if(saving.value)return;const valid=await formRef.value.validate().catch(()=>false);if(!valid||saving.value)return;saving.value=true;try{const payload={...form.value,icon:form.value.uploadIcon||''};await(payload.id?updateMatchCategory(payload):addMatchCategory(payload));proxy.$modal.msgSuccess('赛事类型已保存');open.value=false;await load()}catch(_){}finally{saving.value=false}}
async function remove(row){try{await proxy.$modal.confirm(`确认删除赛事类型“${row.label}”吗？`);await removeMatchCategory(row.id);proxy.$modal.msgSuccess('已删除');await load()}catch(_){}}
onMounted(load)
onActivated(load)
</script>
<style scoped>
.category-toolbar{display:flex;align-items:center;gap:16px;margin-bottom:16px}.category-toolbar p,.category-note{font-size:13px;color:var(--el-text-color-secondary);line-height:1.7;margin:0}.category-note{margin-top:16px}.match-category-page :deep(.el-alert){margin-bottom:16px}@media(max-width:800px){.category-toolbar{align-items:flex-start;flex-direction:column}}
</style>
