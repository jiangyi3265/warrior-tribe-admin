<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="报名编号" prop="signupNo">
            <el-input v-model="queryParams.signupNo" placeholder="请输入报名编号" clearable style="width: 200px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="参赛人" prop="name">
            <el-input v-model="queryParams.name" placeholder="请输入姓名" clearable style="width: 140px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="手机号" prop="mobile">
            <el-input v-model="queryParams.mobile" placeholder="请输入手机号" clearable style="width: 160px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="赛事" prop="matchId">
            <el-select v-model="queryParams.matchId" placeholder="请选择赛事" clearable filterable style="width: 220px">
               <el-option v-for="item in matchOptions" :key="item.value" :label="item.label" :value="item.value" />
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
         <el-col :span="1.5">
            <el-button type="success" plain icon="Check" :disabled="multiple" @click="handleAudit('1')" v-hasPermi="['warrior:signup:audit']">批量确认</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Close" :disabled="multiple" @click="handleAudit('2')" v-hasPermi="['warrior:signup:audit']">批量取消</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Position" @click="checkInRef.open()" v-hasPermi="['warrior:signup:edit']">现场核销 / 检录</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:signup:export']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="signupList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="报名编号" align="center" prop="signupNo" width="180" />
         <el-table-column label="赛事" align="center" prop="matchTitle" min-width="200" :show-overflow-tooltip="true" />
         <el-table-column label="组别" align="center" prop="groupName" width="110" />
         <el-table-column label="参赛日期" align="center" prop="raceDate" width="115" />
         <el-table-column label="参赛时段" align="center" prop="startSlot" width="125" />
         <el-table-column label="参赛人" align="center" prop="name" width="100" />
         <el-table-column label="手机号" align="center" prop="mobile" width="130" />
         <el-table-column label="费用" align="center" prop="amount" width="100">
            <template #default="scope">
               <span>￥{{ Number(scope.row.amount || 0).toFixed(2) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="支付" align="center" prop="payStatus" width="100">
            <template #default="scope">
               <dict-tag :options="wt_pay_status" :value="scope.row.payStatus" />
            </template>
         </el-table-column>
         <el-table-column label="状态" align="center" prop="status" width="100">
            <template #default="scope">
               <dict-tag :options="wt_signup_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="号码布" align="center" prop="bibNo" width="100" />
         <el-table-column label="成绩" align="center" prop="finishTime" width="110" />
         <el-table-column label="检录" align="center" width="90">
            <template #default="scope">
               <el-tag v-if="scope.row.checkInTime" type="success">已检录</el-tag>
               <span v-else>-</span>
            </template>
         </el-table-column>
         <el-table-column label="报名时间" align="center" prop="createTime" width="160">
            <template #default="scope">
               <span>{{ parseTime(scope.row.createTime) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="230" fixed="right" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="primary" @click="showDetail(scope.row)" v-hasPermi="['warrior:signup:query']">详情</el-button>
               <el-button link type="success" icon="Check" v-if="scope.row.status !== '1'"
                  @click="handleAuditRow(scope.row, '1')" v-hasPermi="['warrior:signup:audit']">确认</el-button>
               <el-button link type="danger" icon="Close" v-if="scope.row.status !== '2'"
                  @click="handleAuditRow(scope.row, '2')" v-hasPermi="['warrior:signup:audit']">取消</el-button>
               <el-button link type="primary" icon="Edit" @click="openResult(scope.row)" v-hasPermi="['warrior:signup:edit']">成绩</el-button>
               <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:signup:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <!-- 号码布 / 成绩 / 证书 -->
      <el-dialog title="录入号码布与成绩" v-model="resultOpen" width="620px" append-to-body>
         <el-alert type="info" :closable="false" show-icon class="mb8"
            title="保存后小程序「成绩查询」「勇士证书」会立即显示这里录入的内容。" />
         <el-form ref="resultRef" :model="resultForm" :rules="resultRules" label-width="110px">
            <el-row :gutter="20">
               <el-col :span="24">
                  <el-form-item label="报名编号">
                     <el-input v-model="resultForm.signupNo" disabled />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="号码布" prop="bibNo">
                     <el-input v-model="resultForm.bibNo" maxlength="32" placeholder="如：A1024" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="参赛时段" prop="startSlot">
                     <el-input v-model="resultForm.startSlot" maxlength="64" placeholder="如：09:00-09:30" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="完赛成绩" prop="finishTime">
                     <el-input v-model="resultForm.finishTime" maxlength="8" placeholder="如：1:23:45" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="名次" prop="rankNo">
                     <el-input-number v-model="resultForm.rankNo" :min="0" :max="100000" :precision="0" controls-position="right" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="24">
                  <el-form-item label="证书编号" prop="certificateNo">
                     <el-input v-model="resultForm.certificateNo" maxlength="64" placeholder="留空表示证书尚未生成" />
                  </el-form-item>
               </el-col>
            </el-row>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitResult">保 存</el-button>
               <el-button @click="resultOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>

<el-dialog title="报名详情" v-model="detailOpen" width="760px" append-to-body>
        <el-descriptions :column="2" border><el-descriptions-item v-for="field in detailFields" :key="field[0]" :label="field[1]">{{ detail[field[0]] || '—' }}</el-descriptions-item></el-descriptions>
        <template v-if="detail.participantType === 'child' || detail.participantType === 'family'"><h3>监护人信息</h3><el-descriptions :column="2" border><el-descriptions-item v-for="field in guardianFields" :key="field[0]" :label="field[1]">{{ detail[field[0]] || '—' }}</el-descriptions-item></el-descriptions></template>
      </el-dialog>
      <CheckInDialog ref="checkInRef" @success="getList" />
   </div>
</template>

<script setup name="WtSignup">
import CheckInDialog from '@/components/CheckInDialog/index.vue'
const checkInRef=ref(null)
import { listWtSignup, getWtSignup, delWtSignup } from "@/api/warrior/signup"
import { auditSignup, recordResult } from "@/api/warrior/ops"
import { allWtMatch } from "@/api/warrior/match"

const { proxy } = getCurrentInstance()
const { wt_signup_status, wt_pay_status } = proxy.useDict("wt_signup_status", "wt_pay_status")

const detailOpen=ref(false), detail=ref({})
const detailFields=[["discountCode","优惠 / 延期码"],["discountAmount","抵扣金额"],['signupNo','报名编号'],['matchTitle','赛事'],['groupName','组别'],['raceDate','比赛日期'],['startSlot','时间场次'],['name','参赛人姓名'],['lastName','姓氏'],['firstName','名字'],['residentCity','常驻城市'],['shirtSize','T恤尺码'],['idType','证件类型'],['idCard','证件号码'],['birthday','出生日期'],['mobile','联系电话'],['email','电子邮箱'],['country','国家及地区'],['emergencyName','紧急联系人'],['emergencyMobile','紧急联系电话']]
const guardianFields=[['guardianName','姓名'],['guardianMobile','手机号'],['guardianEmail','电子邮箱'],['guardianIdType','证件类型'],['guardianIdCard','证件号码']]
async function showDetail(row){const res=await getWtSignup(row.signupId);detail.value=res.data;detailOpen.value=true}
const signupList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const multiple = ref(true)
const total = ref(0)
const dateRange = ref([])
const matchOptions = ref([])

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      signupNo: null,
      name: null,
      mobile: null,
      matchId: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function loadMatches() {
   allWtMatch({}).then(res => {
      matchOptions.value = (res.data || []).map(item => ({ value: item.matchId, label: item.title }))
   })
}

function getList() {
   loading.value = true
   listWtSignup(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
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

/* ---------------------------- 审核 ---------------------------- */

const STATUS_TEXT = { "0": "待审核", "1": "已确认", "2": "已取消" }

function handleAudit(status) {
   if (!ids.value.length) return
   proxy.$modal.confirm(`确认将选中的 ${ids.value.length} 条报名标记为「${STATUS_TEXT[status]}」吗？`).then(function () {
      return auditSignup({ signupIds: ids.value, status })
   }).then(res => {
      proxy.$modal.msgSuccess(res.msg || "操作成功")
      getList()
   }).catch(() => { })
}

function handleAuditRow(row, status) {
   proxy.$modal.confirm(`确认将「${row.signupNo}」标记为「${STATUS_TEXT[status]}」吗？`).then(function () {
      return auditSignup({ signupIds: [row.signupId], status })
   }).then(() => {
      proxy.$modal.msgSuccess("操作成功")
      getList()
   }).catch(() => { })
}

function handleDelete(row) {
   proxy.$modal.confirm(`确认删除报名记录「${row.signupNo}」吗？`).then(function () {
      return delWtSignup(row.signupId)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

function handleExport() {
   proxy.download('warrior/signup/export', {
      ...proxy.addDateRange(queryParams.value, dateRange.value)
   }, `signup_${new Date().getTime()}.xlsx`)
}

/* ---------------------------- 成绩 ---------------------------- */

const resultOpen = ref(false)
const resultForm = ref({})
const resultRules = {
   finishTime: [{ pattern: /^(\d{1,2}:)?[0-5]?\d:[0-5]\d$/, message: "完赛成绩格式应为 HH:mm:ss 或 mm:ss", trigger: "blur" }]
}

function openResult(row) {
   resultForm.value = {
      signupId: row.signupId, signupNo: row.signupNo, bibNo: row.bibNo, startSlot: row.startSlot,
      finishTime: row.finishTime, rankNo: row.rankNo || 0, certificateNo: row.certificateNo
   }
   resultOpen.value = true
}

function submitResult() {
   proxy.$refs["resultRef"].validate(valid => {
      if (!valid) return
      recordResult(resultForm.value).then(() => {
         proxy.$modal.msgSuccess("保存成功")
         resultOpen.value = false
         getList()
      })
   })
}

loadMatches()
getList()
</script>
