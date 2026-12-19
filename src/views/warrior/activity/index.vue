<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="活动标题" prop="title">
            <el-input v-model="queryParams.title" placeholder="请输入活动标题" clearable style="width: 180px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="类型" prop="activityType">
            <el-select v-model="queryParams.activityType" placeholder="请选择类型" clearable style="width: 180px">
               <el-option v-for="dict in wt_activity_type" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="城市" prop="city">
            <el-input v-model="queryParams.city" placeholder="请输入城市" clearable style="width: 180px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 180px">
               <el-option v-for="dict in wt_activity_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
         </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['warrior:activity:add']">新增</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['warrior:activity:edit']">修改</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['warrior:activity:remove']">删除</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:activity:list']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="activityList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="ID" align="center" prop="activityId" width="70" />
         <el-table-column label="活动标题" align="center" prop="title" min-width="200" :show-overflow-tooltip="true" />
         <el-table-column label="类型" align="center" prop="activityType" width="100">
            <template #default="scope">
               <dict-tag :options="wt_activity_type" :value="scope.row.activityType" />
            </template>
         </el-table-column>
         <el-table-column label="城市" align="center" prop="city" width="80" />
         <el-table-column label="时间" align="center" prop="timeText" width="180" :show-overflow-tooltip="true" />
         <el-table-column label="费用" align="center" prop="price" width="90">
            <template #default="scope">
               <span>￥{{ Number(scope.row.price || 0).toFixed(2) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="已报名" align="center" prop="sold" width="80" />
         <el-table-column label="名额" align="center" prop="quota" width="70" />
         <el-table-column label="首页推荐" align="center" prop="recommend" width="100">
            <template #default="scope">
               <el-tag v-if="String(scope.row.recommend) === '1'" type="success">是</el-tag>
               <span v-else>否</span>
            </template>
         </el-table-column>
         <el-table-column label="状态" align="center" prop="status" width="110">
            <template #default="scope">
               <dict-tag :options="wt_activity_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="160" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['warrior:activity:edit']">修改</el-button>
               <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:activity:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog :title="title" v-model="open" width="820px" append-to-body>
         <el-form ref="activityRef" :model="form" :rules="rules" label-width="100px">
            <el-row :gutter="20">
            <el-col :span="24">
               <el-form-item label="活动标题" prop="title">
                  <el-input v-model="form.title" placeholder="请输入活动标题" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="活动类型" prop="activityType">
                  <el-select v-model="form.activityType" placeholder="请选择活动类型" style="width: 100%">
                     <el-option v-for="dict in wt_activity_type" :key="dict.value" :label="dict.label" :value="dict.value" />
                  </el-select>
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="城市" prop="city">
                  <el-input v-model="form.city" placeholder="请输入城市" />
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="详细地址" prop="address">
                  <el-input v-model="form.address" placeholder="请输入详细地址" />
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="首页推荐" prop="recommend">
                  <el-radio-group v-model="form.recommend">
                     <el-radio value="0">否</el-radio>
                     <el-radio value="1">是</el-radio>
                  </el-radio-group>
                  <div class="home-recommend-help">设为“是”并保存后，报名中的活动会使用下方封面图展示在小程序首页。</div>
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="封面图" prop="cover">
                  <image-upload v-model="form.cover" :limit="1" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="时间文案" prop="timeText">
                  <el-input v-model="form.timeText" placeholder="请输入时间文案" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="开始时间" prop="startTime">
                  <el-date-picker v-model="form.startTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择开始时间" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="结束时间" prop="endTime">
                  <el-date-picker v-model="form.endTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择结束时间" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="24"><SessionEditor ref="sessionEditorRef" v-model="form.sessions" :start-time="form.startTime" /></el-col>
            <el-col :span="12">
               <el-form-item label="费用" prop="price">
                  <el-input-number v-model="form.price" :min="0" :precision="2" :step="10" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="名额(0不限)" prop="quota">
                  <el-input-number v-model="form.quota" :min="0" :precision="0" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="状态" prop="status">
                  <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
                     <el-option v-for="dict in wt_activity_status" :key="dict.value" :label="dict.label" :value="dict.value" />
                  </el-select>
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="显示顺序" prop="sortNo">
                  <el-input-number v-model="form.sortNo" :min="0" :precision="0" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="活动介绍" prop="description">
                  <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入活动介绍" />
               </el-form-item>
            </el-col>
<el-col :span="12"><el-form-item label="报名开始"><el-date-picker v-model="form.signStart" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="报名截止"><el-date-picker v-model="form.signEnd" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%" /></el-form-item></el-col>
            <el-col :span="12"><el-form-item label="最低年龄"><el-input-number v-model="form.minAge" :min="0" :max="120" :precision="0" /><div class="el-form-item__description">按所选场次日期计算；未分场次时按活动开始日期。0 表示不限。</div></el-form-item></el-col>
            <el-col :span="24"><el-form-item label="活动详情"><editor v-model="form.content" :min-height="240" /></el-form-item></el-col>
            <el-col :span="24"><el-form-item label="报名须知"><editor v-model="form.signupNotice" :min-height="160" /></el-form-item></el-col>
            </el-row>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitForm">确 定</el-button>
               <el-button @click="cancel">取 消</el-button>
            </div>
         </template>
      </el-dialog>

   </div>
</template>

<script setup name="WtActivity">
import SessionEditor from "./SessionEditor.vue"
import { listWtActivity, getWtActivity, addWtActivity, updateWtActivity, delWtActivity } from "@/api/warrior/activity"

const { proxy } = getCurrentInstance()

const { wt_activity_type, wt_activity_status } = proxy.useDict("wt_activity_type", "wt_activity_status")

const sessionEditorRef = ref(null)
const activityList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")

const data = reactive({
   form: {},
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      title: null,
      activityType: null,
      city: null,
      status: null
   },
   rules: {
      title: [{ required: true, message: "活动标题不能为空", trigger: "blur" }],
      activityType: [{ required: true, message: "活动类型不能为空", trigger: "change" }],
      city: [{ required: true, message: "城市不能为空", trigger: "blur" }],
      status: [{ required: true, message: "状态不能为空", trigger: "change" }]
   }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询活动列表 */
function getList() {
   loading.value = true
   listWtActivity(queryParams.value).then(response => {
      activityList.value = response.rows
      total.value = response.total
   }).catch(() => {}).finally(() => { loading.value = false })
}

/** 取消按钮 */
function cancel() {
   open.value = false
   reset()
}

/** 表单重置 */
function reset() {
   form.value = { sessions: [], title: "", activityType: "社群活动", city: "", address: "", cover: "", timeText: "", startTime: null, endTime: null, signStart: null, signEnd: null, minAge: 0, content: "", signupNotice: "", price: 0, quota: 0, status: "2", recommend: "0", sortNo: 0, description: "" }
   proxy.resetForm("activityRef")
}

/** 搜索按钮操作 */
function handleQuery() {
   queryParams.value.pageNum = 1
   getList()
}

/** 重置按钮操作 */
function resetQuery() {
   proxy.resetForm("queryRef")
   handleQuery()
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
   ids.value = selection.map(item => item.activityId)
   single.value = selection.length != 1
   multiple.value = !selection.length
}

/** 新增按钮操作 */
function handleAdd() {
   reset()
   open.value = true
   title.value = "新增活动"
}

/** 修改按钮操作 */
function handleUpdate(row) {
   reset()
   const activityId = row.activityId || ids.value[0]
   getWtActivity(activityId).then(response => {
      form.value = { ...response.data, recommend: String(response.data.recommend ?? "0"), sessions: response.data.sessions || [] }
      open.value = true
      title.value = "修改活动"
   })
}

/** 提交按钮 */
function submitForm() {
   proxy.$refs["activityRef"].validate(valid => {
      if (valid) {
         if (form.value.recommend === "1" && !String(form.value.cover || "").trim()) {
            proxy.$modal.msgError("请先上传封面图，首页推荐需要展示活动封面")
            return
         }
         const sessionError = sessionEditorRef.value?.validate()
         if (sessionError) { proxy.$modal.msgError(sessionError); return }
         if (form.value.activityId != null) {
            updateWtActivity(form.value).then(response => {
               proxy.$modal.msgSuccess("修改成功")
               open.value = false
               getList()
            })
         } else {
            addWtActivity(form.value).then(response => {
               proxy.$modal.msgSuccess("新增成功")
               open.value = false
               getList()
            })
         }
      }
   })
}

/** 删除按钮操作 */
function handleDelete(row) {
   const activityIds = row.activityId || ids.value
   proxy.$modal.confirm('确认删除选中的活动数据吗？').then(function () {
      return delWtActivity(activityIds)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

/** 导出按钮操作 */
function handleExport() {
   proxy.download('warrior/activity/export', {
      ...queryParams.value
   }, `activity_${new Date().getTime()}.xlsx`)
}

getList()
</script>

<style scoped>
.home-recommend-help {
   flex-basis: 100%;
   color: var(--el-text-color-secondary);
   font-size: 13px;
   line-height: 1.6;
}
</style>
