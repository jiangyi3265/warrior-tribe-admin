<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="赛事名称" prop="title">
            <el-input v-model="queryParams.title" placeholder="请输入赛事名称" clearable style="width: 180px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="品牌" prop="brandId">
            <el-select v-model="queryParams.brandId" placeholder="请选择品牌" clearable style="width: 160px">
               <el-option v-for="item in brandOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="类型" prop="category">
            <el-select v-model="queryParams.category" placeholder="请选择类型" clearable style="width: 160px">
               <el-option v-for="dict in wt_match_category" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 140px">
               <el-option v-for="dict in wt_match_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
         </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['warrior:match:add']">新增</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['warrior:match:edit']">修改</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Document" :disabled="single" @click="handleNotice" v-hasPermi="['warrior:match:edit']">用户须知</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['warrior:match:remove']">删除</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:match:export']">导出</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button plain icon="Setting" @click="$router.push('/warrior/matchCategory')" v-hasPermi="['warrior:matchCategory:list']">管理赛事类型</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="matchList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="ID" align="center" prop="matchId" width="70" />
         <el-table-column label="赛事名称" align="center" prop="title" min-width="220" :show-overflow-tooltip="true" />
         <el-table-column label="品牌" align="center" prop="brandName" width="130" />
         <el-table-column label="类型" align="center" prop="category" width="110">
            <template #default="scope">
               <dict-tag :options="wt_match_category" :value="scope.row.category" />
            </template>
         </el-table-column>
         <el-table-column label="地点" align="center" prop="location" width="160" :show-overflow-tooltip="true" />
         <el-table-column label="时间" align="center" prop="timeText" width="120" />
         <el-table-column label="起售价" align="center" prop="price" width="100">
            <template #default="scope">
               <span>￥{{ Number(scope.row.price || 0).toFixed(2) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="报名/名额" align="center" width="110">
            <template #default="scope">
               <span>{{ scope.row.sold || 0 }} / {{ scope.row.quota ? scope.row.quota : '不限' }}</span>
            </template>
         </el-table-column>
         <el-table-column label="推荐" align="center" prop="recommend" width="80">
            <template #default="scope">
               <el-tag v-if="scope.row.recommend === '1'" type="danger">首页</el-tag>
               <span v-else>-</span>
            </template>
         </el-table-column>
         <el-table-column label="状态" align="center" prop="status" width="110">
            <template #default="scope">
               <dict-tag :options="wt_match_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="280" fixed="right" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="warning" icon="Tickets" @click="openProjects(scope.row)" v-hasPermi="['warrior:match:query']">场次与组别</el-button>
               <el-button link type="primary" icon="Document" @click="handleNotice(scope.row)" v-hasPermi="['warrior:match:edit']">用户须知</el-button>
               <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['warrior:match:edit']">修改</el-button>
               <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:match:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <MatchNoticeEditor v-model="noticeDialogOpen" :match-id="noticeMatchId" @saved="getList" />

      <!-- 赛事表单 -->
      <el-dialog :title="title" v-model="open" width="min(1000px, 96vw)" :close-on-click-modal="false" :show-close="!saving&&!coverUploading&&!contentUploading&&!noticeUploading" :close-on-press-escape="!saving&&!coverUploading&&!contentUploading&&!noticeUploading" append-to-body destroy-on-close>
         <el-form ref="matchRef" :model="form" :rules="rules" :disabled="saving" label-width="100px">
            <el-row :gutter="20">
               <el-col :span="24">
                  <el-form-item label="赛事名称" prop="title">
                     <el-input v-model="form.title" placeholder="请输入赛事名称" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="所属品牌" prop="brandId">
                     <el-select v-model="form.brandId" placeholder="请选择品牌" style="width: 100%">
                        <el-option v-for="item in brandOptions" :key="item.value" :label="item.label" :value="item.value" />
                     </el-select>
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="赛事类型" prop="category">
                     <el-select v-model="form.category" placeholder="请选择类型" style="width: 100%">
                        <el-option v-for="dict in wt_match_category" :key="dict.value" :label="dict.label + (dict.status === '1' ? '（已停用）' : '')" :value="dict.value" :disabled="dict.status !== '0' && dict.value !== form.category" />
                     </el-select>
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="城市" prop="city">
                     <el-input v-model="form.city" placeholder="如：浙江" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="举办地点" prop="location">
                     <el-input v-model="form.location" placeholder="如：浙江 · 莫干山" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="时间文案" prop="timeText">
                     <el-input v-model="form.timeText" placeholder="如：11月7-8日" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="起售价" prop="price">
                     <el-input-number v-model="form.price" :min="0" :precision="2" :step="50" controls-position="right" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="开赛日期" prop="startDate">
                     <el-date-picker v-model="form.startDate" type="date" value-format="YYYY-MM-DD" placeholder="开赛日期" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="结束日期" prop="endDate">
                     <el-date-picker v-model="form.endDate" type="date" value-format="YYYY-MM-DD" placeholder="结束日期" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="24">
                  <match-session-editor ref="sessionRef" v-model="form.projects" :start-date="form.startDate" :end-date="form.endDate" :price="Number(form.price || 0)" :can-remove="checkPermi(['warrior:match:remove'])" @update:model-value="sessionError=''" @extend-range="range => Object.assign(form, range)" @remove="id => form.removedProjectIds.push(id)" />
                  <el-alert v-if="sessionError" :title="sessionError" type="error" :closable="false" show-icon style="margin-bottom:20px" />
               </el-col>
               <el-col :span="12">
                  <el-form-item label="报名开始" prop="signStart">
                     <el-date-picker v-model="form.signStart" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="报名开始时间" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="报名截止" prop="signEnd">
                     <el-date-picker v-model="form.signEnd" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="报名截止时间" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="8">
                  <el-form-item label="总名额" prop="quota">
                     <el-input-number v-model="form.quota" :min="0" :precision="0" controls-position="right" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="8">
                  <el-form-item label="显示顺序" prop="sortNo">
                     <el-input-number v-model="form.sortNo" :min="0" :precision="0" controls-position="right" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="8">
                  <el-form-item label="状态" prop="status">
                     <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
                        <el-option v-for="dict in wt_match_status" :key="dict.value" :label="dict.label" :value="dict.value" />
                     </el-select>
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="首页推荐" prop="recommend">
                     <el-radio-group v-model="form.recommend">
                        <el-radio v-for="dict in wt_yes_no" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
                     </el-radio-group>
                  </el-form-item>
               </el-col>
               <el-col :span="24">
                  <el-form-item label="封面图" prop="cover">
                     <image-upload v-model="form.cover" :limit="1" @uploading="coverUploading=$event" />
                  </el-form-item>
               </el-col>
               <el-col :span="24">
                  <el-form-item label="赛事简介" prop="description">
                     <el-input v-model="form.description" type="textarea" :rows="3" placeholder="小程序列表与详情页顶部展示" />
                  </el-form-item>
               </el-col>
               <el-col :span="24">
                  <el-form-item label="用户须知" prop="signupNotice">
                     <div style="width:100%">
                        <editor v-model="form.signupNotice" documents :min-height="192" @uploading="noticeUploading=$event" />
                        <p class="el-form-item__tip" style="color:#909399;font-size:12px;line-height:1.7">填写后，用户报名此赛事前会弹出须知；留空不弹出。请填写主办方确认的本赛事正式内容。</p>
                     </div>
                  </el-form-item>
                  <el-form-item label="赛事详情" prop="content">
                     <editor v-model="form.content" :min-height="192" @uploading="contentUploading=$event" />
                  </el-form-item>
               </el-col>
            </el-row>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" :loading="saving" :disabled="coverUploading||contentUploading||noticeUploading" @click="submitForm">保存赛事与场次</el-button>
               <el-button :disabled="saving||coverUploading||contentUploading||noticeUploading" @click="cancel">取 消</el-button>
            </div>
         </template>
      </el-dialog>

      <!-- 组别管理 -->
      <el-drawer v-model="projectOpen" :title="`${projectMatch.title || ''} - 场次与组别管理`" size="70%" append-to-body>
         <el-row :gutter="10" class="mb8">
            <el-col :span="1.5">
               <el-button type="primary" plain icon="Plus" @click="handleProjectAdd" v-hasPermi="['warrior:match:add']">新增组别</el-button>
            </el-col>
         </el-row>
         <el-table v-loading="projectLoading" :data="projectList">
            <el-table-column label="报名表" width="120"><template #default="scope">{{ participantLabels[scope.row.participantType || 'auto'] }}</template></el-table-column>
            <el-table-column label="组别名称" align="center" prop="projectName" min-width="140" />
            <el-table-column label="价格" align="center" prop="price" width="110">
               <template #default="scope">
                  <span>￥{{ Number(scope.row.price || 0).toFixed(2) }}</span>
               </template>
            </el-table-column>
            <el-table-column label="报名/名额" align="center" width="110">
               <template #default="scope">
                  <span>{{ scope.row.sold || 0 }} / {{ scope.row.quota ? scope.row.quota : '不限' }}</span>
               </template>
            </el-table-column>
            <el-table-column label="年龄" align="center" width="110">
               <template #default="scope">
                  <span>{{ scope.row.minAge || 0 }} - {{ scope.row.maxAge ? scope.row.maxAge : '不限' }}</span>
               </template>
            </el-table-column>
            <el-table-column label="参赛日期" align="center" prop="raceDate" width="120" />
            <el-table-column label="参赛时段" align="center" prop="startSlot" width="140" />
            <el-table-column label="状态" align="center" prop="status" width="100">
               <template #default="scope">
                  <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
               </template>
            </el-table-column>
            <el-table-column label="操作" align="center" width="140" class-name="small-padding fixed-width">
               <template #default="scope">
                  <el-button link type="primary" icon="Edit" @click="handleProjectEdit(scope.row)" v-hasPermi="['warrior:match:edit']">修改</el-button>
                  <el-button link type="danger" icon="Delete" @click="handleProjectDelete(scope.row)" v-hasPermi="['warrior:match:remove']">删除</el-button>
               </template>
            </el-table-column>
         </el-table>

         <el-dialog :title="projectTitle" v-model="projectFormOpen" width="680px" append-to-body>
            <el-form ref="projectRef" :model="projectForm" :rules="projectRules" label-width="110px">
               <el-row :gutter="20">
                  <el-col :span="24">
                     <el-form-item label="报名表类型" prop="participantType"><el-select v-model="projectForm.participantType"><el-option v-for="(label,key) in participantLabels" :key="key" :label="label" :value="key" /></el-select><div class="el-form-item__description">儿童填写儿童和监护人信息；亲子还需填写监护人证件。</div></el-form-item>
                     <el-form-item label="组别图片" prop="cover"><image-upload v-model="projectForm.cover" :limit="1" /></el-form-item>
                     <el-form-item label="分开填写姓名"><el-switch v-model="projectForm.splitName" active-value="1" inactive-value="0" /><span style="margin-left:12px">分别填写姓氏与名字</span></el-form-item>
                     <el-form-item label="常驻城市必填"><el-switch v-model="projectForm.requireCity" active-value="1" inactive-value="0" /></el-form-item>
                     <el-form-item label="T恤尺码"><el-input v-model="projectForm.shirtSizes" placeholder="如：130,140,150,160,170；留空则不询问尺码" maxlength="255" /></el-form-item>
                     <el-form-item label="组别名称" prop="projectName">
                        <el-input v-model="projectForm.projectName" placeholder="如：公开组 / 精英组" />
                     </el-form-item>
                  </el-col>
                  <el-col :span="12">
                     <el-form-item label="价格" prop="price">
                        <el-input-number v-model="projectForm.price" :min="0" :precision="2" :step="50" controls-position="right" style="width: 100%" />
                     </el-form-item>
                  </el-col>
                  <el-col :span="12">
                     <el-form-item label="名额(0不限)" prop="quota">
                        <el-input-number v-model="projectForm.quota" :min="0" :precision="0" controls-position="right" style="width: 100%" />
                     </el-form-item>
                  </el-col>
                  <el-col :span="12">
                     <el-form-item label="最小年龄" prop="minAge">
                        <el-input-number v-model="projectForm.minAge" :min="0" :precision="0" controls-position="right" style="width: 100%" />
                     </el-form-item>
                  </el-col>
                  <el-col :span="12">
                     <el-form-item label="最大年龄" prop="maxAge">
                        <el-input-number v-model="projectForm.maxAge" :min="0" :precision="0" controls-position="right" style="width: 100%" />
                     </el-form-item>
                  </el-col>
                  <el-col :span="12">
                     <el-form-item label="参赛日期" prop="raceDate">
                        <el-date-picker v-model="projectForm.raceDate" type="date" value-format="YYYY-MM-DD"
                           placeholder="请选择参赛日期" :disabled-date="disableProjectDate" style="width: 100%" />
                     </el-form-item>
                  </el-col>
                  <el-col :span="12">
                     <el-form-item label="参赛时段" prop="startSlot">
                        <el-input v-model="projectForm.startSlot" placeholder="如：09:00-09:30" />
                     </el-form-item>
                  </el-col>
                  <el-col :span="12">
                     <el-form-item label="显示顺序" prop="sortNo">
                        <el-input-number v-model="projectForm.sortNo" :min="0" :precision="0" controls-position="right" style="width: 100%" />
                     </el-form-item>
                  </el-col>
                  <el-col :span="12">
                     <el-form-item label="状态" prop="status">
                        <el-radio-group v-model="projectForm.status">
                           <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
                        </el-radio-group>
                     </el-form-item>
                  </el-col>
               </el-row>
            </el-form>
            <template #footer>
               <div class="dialog-footer">
                  <el-button type="primary" @click="submitProject">确 定</el-button>
                  <el-button @click="projectFormOpen = false">取 消</el-button>
               </div>
            </template>
         </el-dialog>
      </el-drawer>
   </div>
</template>

<script setup name="WtMatch">
import { listWtMatch, getWtMatch, addWtMatch, updateWtMatch, delWtMatch } from "@/api/warrior/match"
import { addWtMatchProject, updateWtMatchProject, delWtMatchProject } from "@/api/warrior/project"
import { getMatchProjects } from "@/api/warrior/ops"
import { allWtBrand } from "@/api/warrior/brand"
import { matchCategoryOptions } from '@/api/warrior/matchCategory'
import MatchNoticeEditor from './NoticeEditor.vue'
import {useRoute} from 'vue-router'
import MatchSessionEditor from './SessionEditor.vue'
import { checkPermi } from '@/utils/permission'

const { proxy } = getCurrentInstance()
const { wt_match_status, wt_yes_no, sys_normal_disable } = proxy.useDict("wt_match_status", "wt_yes_no", "sys_normal_disable")
const wt_match_category = ref([])
async function loadCategories() {
   const response = await matchCategoryOptions()
   wt_match_category.value = (response.data || []).map(row => ({...row, elTagType:'info'}))
}

const route=useRoute()
const noticeDialogOpen=ref(false),noticeMatchId=ref(null)
function handleNotice(row){const id=row?.matchId||ids.value[0];if(!id)return;noticeMatchId.value=id;noticeDialogOpen.value=true}
watch(()=>route.query.noticeId,id=>{if(/^\d+$/.test(String(id||''))&&checkPermi(['warrior:match:edit']))handleNotice({matchId:Number(id)})},{immediate:true})

const matchList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const brandOptions = ref([])
const sessionRef = ref(null)
const sessionError = ref('')
const saving = ref(false)
const coverUploading = ref(false), contentUploading = ref(false), noticeUploading = ref(false)

const data = reactive({
   form: {},
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      title: null,
      brandId: null,
      category: null,
      status: null
   },
   rules: {
      title: [{ required: true, message: "赛事名称不能为空", trigger: "blur" }],
      brandId: [{ required: true, message: "所属品牌不能为空", trigger: "change" }],
      category: [{ required: true, message: "赛事类型不能为空", trigger: "change" }],
      status: [{ required: true, message: "状态不能为空", trigger: "change" }]
   }
})
const { queryParams, form, rules } = toRefs(data)

/* ---------------------------- 赛事 ---------------------------- */

function loadBrands() {
   allWtBrand({ status: "0" }).then(res => {
      brandOptions.value = (res.data || []).map(item => ({ value: item.brandId, label: item.brandName }))
   })
}

function getList() {
   loading.value = true
   listWtMatch(queryParams.value).then(response => {
      matchList.value = response.rows
      total.value = response.total
   }).catch(() => {}).finally(() => { loading.value = false })
}

function cancel() {
   open.value = false
   reset()
}

function reset() {
   form.value = {
      matchId: null, brandId: null, category: null, title: "", cover: "", city: "", location: "",
      timeText: "", startDate: null, endDate: null, signStart: null, signEnd: null,
      price: 0, quota: 0, status: "1", recommend: "0", description: "", content: "", signupNotice: "", sortNo: 0,
      projects: [], removedProjectIds: []
   }
   sessionError.value = ''
   proxy.resetForm("matchRef")
}

function handleQuery() {
   queryParams.value.pageNum = 1
   getList()
}

function resetQuery() {
   proxy.resetForm("queryRef")
   handleQuery()
}

function handleSelectionChange(selection) {
   ids.value = selection.map(item => item.matchId)
   single.value = selection.length != 1
   multiple.value = !selection.length
}

async function handleAdd() {
   await loadCategories()
   reset()
   open.value = true
   title.value = "新增赛事"
}

async function handleUpdate(row) {
   await loadCategories()
   reset()
   const matchId = row.matchId || ids.value[0]
   getWtMatch(matchId).then(response => {
      form.value = { ...response.data, projects: response.data.projects || [], removedProjectIds: [] }
      open.value = true
      title.value = "修改赛事"
   })
}

async function submitForm() {
   if (saving.value || coverUploading.value || contentUploading.value || noticeUploading.value) return
   const valid = await proxy.$refs.matchRef.validate().catch(() => false)
   if (!valid || saving.value || coverUploading.value || contentUploading.value || noticeUploading.value) return
   sessionError.value = sessionRef.value?.validate() || ''
   if (sessionError.value) { sessionRef.value.focusInvalid(); return }
   saving.value = true
   try {
      const payload = { ...form.value, projects: form.value.projects.map(({_key,_startTime,_endTime,...row}) => row) }
      await (payload.matchId != null ? updateWtMatch(payload) : addWtMatch(payload))
      proxy.$modal.msgSuccess('赛事与场次已保存')
      open.value = false
      getList()
   } catch (_) { /* Request interceptor displays the server's validation error; keep the form. */ }
   finally { saving.value = false }
}

function handleDelete(row) {
   const matchIds = row.matchId || ids.value
   proxy.$modal.confirm('确认删除选中的赛事吗？删除后小程序将不再展示。').then(function () {
      return delWtMatch(matchIds)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

function handleExport() {
   proxy.download('warrior/match/export', { ...queryParams.value }, `match_${new Date().getTime()}.xlsx`)
}

/* ---------------------------- 组别 ---------------------------- */

const participantLabels = { auto: '按赛事类型', adult: '成人报名', child: '儿童报名', family: '亲子报名' }
const projectOpen = ref(false)
const projectFormOpen = ref(false)
const projectLoading = ref(false)
const projectList = ref([])
const projectMatch = ref({})
const projectTitle = ref("")
const projectForm = ref({})
const projectRules = {
   projectName: [{ required: true, message: "组别名称不能为空", trigger: "blur" }],
   raceDate: [{ required: true, message: "请选择参赛日期", trigger: "change" }],
   startSlot: [{ required: true, message: "请填写参赛时段", trigger: "blur" }]
}

function dateOnly(value) {
   return value ? String(value).slice(0, 10) : null
}

function disableProjectDate(date) {
   const value = date.getTime()
   const start = projectMatch.value.startDate ? new Date(dateOnly(projectMatch.value.startDate) + 'T00:00:00').getTime() : null
   const end = projectMatch.value.endDate ? new Date(dateOnly(projectMatch.value.endDate) + 'T23:59:59').getTime() : null
   return (start != null && value < start) || (end != null && value > end)
}

function openProjects(row) {
   projectMatch.value = row
   projectOpen.value = true
   loadProjects()
}

function loadProjects() {
   projectLoading.value = true
   getMatchProjects(projectMatch.value.matchId).then(res => {
      projectList.value = res.data || []
   }).catch(() => {}).finally(() => {
      projectLoading.value = false
   })
}

function handleProjectAdd() {
   projectForm.value = {
      projectId: null, matchId: projectMatch.value.matchId, projectName: "", price: 0,
      quota: 0, participantType: 'auto', splitName: '1', requireCity: '1', shirtSizes: '', minAge: 0, maxAge: 0, raceDate: dateOnly(projectMatch.value.startDate),
      startSlot: "", sortNo: 0, status: "0"
   }
   projectTitle.value = "新增组别"
   projectFormOpen.value = true
}

function handleProjectEdit(row) {
   projectForm.value = { participantType: 'auto', ...row }
   projectTitle.value = "修改组别"
   projectFormOpen.value = true
}

function submitProject() {
   proxy.$refs["projectRef"].validate(valid => {
      if (!valid) return
      const action = projectForm.value.projectId ? updateWtMatchProject : addWtMatchProject
      action(projectForm.value).then(() => {
         proxy.$modal.msgSuccess("保存成功")
         projectFormOpen.value = false
         loadProjects()
         getList()
      })
   })
}

function handleProjectDelete(row) {
   proxy.$modal.confirm(`确认删除组别「${row.projectName}」吗？`).then(function () {
      return delWtMatchProject(row.projectId)
   }).then(() => {
      loadProjects()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

loadBrands()
onActivated(() => loadCategories().catch(() => {}))
getList()
</script>
