<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="报名编号" prop="signupNo">
            <el-input v-model="queryParams.signupNo" placeholder="请输入报名编号" clearable style="width: 200px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="参与人" prop="name">
            <el-input v-model="queryParams.name" placeholder="请输入姓名" clearable style="width: 140px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="手机号" prop="mobile">
            <el-input v-model="queryParams.mobile" placeholder="请输入手机号" clearable style="width: 160px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="活动" prop="activityId">
            <el-select v-model="queryParams.activityId" placeholder="请选择活动" clearable filterable style="width: 220px">
               <el-option v-for="item in activityOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 130px">
               <el-option v-for="dict in wt_signup_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="报名时间">
            <el-date-picker v-model="dateRange" value-format="YYYY-MM-DD" type="daterange"
               range-separator="-" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 240px" />
         </el-form-item>
         <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
         </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
         <el-col :span="1.5"><el-button type="primary" plain icon="Position" @click="checkInRef.open()" v-hasPermi="['warrior:actsignup:audit','warrior:signup:edit']">现场核销</el-button></el-col>
         <el-col :span="1.5">
            <el-button type="success" plain icon="Check" :disabled="multiple" @click="handleAudit('1')" v-hasPermi="['warrior:actsignup:audit']">批量确认</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Close" :disabled="multiple" @click="handleAudit('2')" v-hasPermi="['warrior:actsignup:audit']">批量取消</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:actsignup:export']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="signupList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="报名编号" align="center" prop="signupNo" width="180" />
         <el-table-column label="活动" align="center" prop="activityTitle" min-width="200" :show-overflow-tooltip="true" />
         <el-table-column label="活动日期" prop="sessionDate" width="115" /><el-table-column label="时间场次" prop="startSlot" min-width="185" :show-overflow-tooltip="true" />
         <el-table-column label="城市" align="center" prop="activityCity" width="90" />
         <el-table-column label="参与人" align="center" prop="name" width="100" />
         <el-table-column label="手机号" align="center" prop="mobile" width="130" />
         <el-table-column label="费用" align="center" prop="amount" width="100">
            <template #default="scope">
               <span>{{ Number(scope.row.amount || 0) > 0 ? '￥' + Number(scope.row.amount).toFixed(2) : '免费' }}</span>
            </template>
         </el-table-column>
         <el-table-column label="备注" align="center" prop="note" min-width="160" :show-overflow-tooltip="true" />
         <el-table-column label="状态" align="center" prop="status" width="100">
            <template #default="scope">
               <dict-tag :options="wt_signup_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="报名时间" align="center" prop="createTime" width="160">
            <template #default="scope">
               <span>{{ parseTime(scope.row.createTime) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="核销状态" width="170"><template #default="scope"><el-tag :type="scope.row.checkInTime?'success':'info'">{{ scope.row.checkInTime?'已核销':'未核销' }}</el-tag><div v-if="scope.row.checkInTime">{{ parseTime(scope.row.checkInTime) }}</div></template></el-table-column>
         <el-table-column label="证件类型" prop="idType" width="110" /><el-table-column label="证件号码" prop="idCard" width="170" /><el-table-column label="出生日期" prop="birthday" width="120" />
         <el-table-column label="操作" align="center" width="190" fixed="right" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="success" icon="Check" v-if="scope.row.status !== '1'"
                  @click="handleAuditRow(scope.row, '1')" v-hasPermi="['warrior:actsignup:audit']">确认</el-button>
               <el-button link type="danger" icon="Close" v-if="scope.row.status !== '2'"
                  @click="handleAuditRow(scope.row, '2')" v-hasPermi="['warrior:actsignup:audit']">取消</el-button>
               <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:actsignup:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />
      <CheckInDialog ref="checkInRef" @success="getList" />
   </div>
</template>

<script setup name="WtActivitySignup">
import CheckInDialog from '@/components/CheckInDialog/index.vue'
const checkInRef=ref(null)
import { listWtActivitySignup, delWtActivitySignup } from "@/api/warrior/activitySignup"
import { allWtActivity } from "@/api/warrior/activity"
import { auditActivitySignup } from "@/api/warrior/ops"

const { proxy } = getCurrentInstance()
const { wt_signup_status } = proxy.useDict("wt_signup_status")

const signupList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const multiple = ref(true)
const total = ref(0)
const dateRange = ref([])
const activityOptions = ref([])

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      signupNo: null,
      name: null,
      mobile: null,
      activityId: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function loadActivities() {
   allWtActivity({}).then(res => {
      activityOptions.value = (res.data || []).map(item => ({ value: item.activityId, label: item.title }))
   })
}

function getList() {
   loading.value = true
   listWtActivitySignup(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      signupList.value = response.rows
      total.value = response.total
   }).catch(() => {}).finally(() => { loading.value = false })
}

function handleQuery() {
   queryParams.value.pageNum = 1
   getList()
}

function resetQuery() {
   dateRange.value = []
   proxy.resetForm("queryRef")
   handleQuery()
}

function handleSelectionChange(selection) {
   ids.value = selection.map(item => item.signupId)
   multiple.value = !selection.length
}

const STATUS_TEXT = { "0": "待审核", "1": "已确认", "2": "已取消" }

function handleAudit(status) {
   if (!ids.value.length) return
   proxy.$modal.confirm(`确认将选中的 ${ids.value.length} 条报名标记为「${STATUS_TEXT[status]}」吗？`).then(function () {
      return auditActivitySignup({ signupIds: ids.value, status })
   }).then(res => {
      proxy.$modal.msgSuccess(res.msg || "操作成功")
      getList()
   }).catch(() => { })
}

function handleAuditRow(row, status) {
   proxy.$modal.confirm(`确认将「${row.signupNo}」标记为「${STATUS_TEXT[status]}」吗？`).then(function () {
      return auditActivitySignup({ signupIds: [row.signupId], status })
   }).then(() => {
      proxy.$modal.msgSuccess("操作成功")
      getList()
   }).catch(() => { })
}

function handleDelete(row) {
   proxy.$modal.confirm(`确认删除报名记录「${row.signupNo}」吗？`).then(function () {
      return delWtActivitySignup(row.signupId)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

function handleExport() {
   proxy.download('warrior/activitySignup/export', {
      ...proxy.addDateRange(queryParams.value, dateRange.value)
   }, `activity_signup_${new Date().getTime()}.xlsx`)
}

loadActivities()
getList()
</script>
