<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="会员ID" prop="memberId">
            <el-input v-model="queryParams.memberId" placeholder="请输入会员ID" clearable style="width: 140px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="来源" prop="source">
            <el-select v-model="queryParams.source" placeholder="请选择来源" clearable style="width: 150px">
               <el-option v-for="dict in wt_points_source" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="说明" prop="title">
            <el-input v-model="queryParams.title" placeholder="请输入说明关键字" clearable style="width: 200px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="发生时间">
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
            <el-button type="primary" plain icon="Coin" @click="openAdjust" v-hasPermi="['warrior:points:adjust']">积分调整</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:points:export']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="pointsList">
         <el-table-column label="ID" align="center" prop="recordId" width="80" />
         <el-table-column label="会员" align="center" prop="memberNickname" min-width="140" :show-overflow-tooltip="true" />
         <el-table-column label="手机号" align="center" prop="memberMobile" width="140">
            <template #default="scope"><span>{{ scope.row.memberMobile || '未绑定' }}</span></template>
         </el-table-column>
         <el-table-column label="积分变动" align="center" prop="points" width="110">
            <template #default="scope">
               <span :style="{ color: scope.row.points >= 0 ? '#67c23a' : '#f56c6c' }">
                  {{ scope.row.points >= 0 ? '+' : '' }}{{ scope.row.points }}
               </span>
            </template>
         </el-table-column>
         <el-table-column label="变动后余额" align="center" prop="balance" width="110" />
         <el-table-column label="来源" align="center" prop="source" width="120">
            <template #default="scope">
               <dict-tag :options="wt_points_source" :value="scope.row.source" />
            </template>
         </el-table-column>
         <el-table-column label="说明" align="center" prop="title" min-width="240" :show-overflow-tooltip="true" />
         <el-table-column label="发生时间" align="center" prop="createTime" width="170">
            <template #default="scope">
               <span>{{ parseTime(scope.row.createTime) }}</span>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog title="积分调整" v-model="adjustOpen" width="520px" append-to-body>
         <el-form ref="adjustRef" :model="adjustForm" :rules="adjustRules" label-width="100px">
            <el-form-item label="会员" prop="memberId">
               <el-select v-model="adjustForm.memberId" placeholder="请选择会员" filterable style="width: 100%">
                  <el-option v-for="item in memberOptions" :key="item.value" :label="item.label" :value="item.value" />
               </el-select>
            </el-form-item>
            <el-form-item label="积分变动" prop="points">
               <el-input-number v-model="adjustForm.points" :step="10" :precision="0" controls-position="right" style="width: 100%" />
               <div class="points-hint">正数为增加，负数为扣减</div>
            </el-form-item>
            <el-form-item label="说明" prop="title">
               <el-input v-model="adjustForm.title" placeholder="如：活动奖励 / 违规扣减" />
            </el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitAdjust">确 定</el-button>
               <el-button @click="adjustOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>
   </div>
</template>

<script setup name="WtPointsRecord">
import { listWtPointsRecord } from "@/api/warrior/points"
import { allWtMember } from "@/api/warrior/member"
import { adjustPoints } from "@/api/warrior/ops"

const { proxy } = getCurrentInstance()
const { wt_points_source } = proxy.useDict("wt_points_source")

const pointsList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const dateRange = ref([])
const memberOptions = ref([])

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      memberId: null,
      source: null,
      title: null
   }
})
const { queryParams } = toRefs(data)

function getList() {
   loading.value = true
   listWtPointsRecord(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      pointsList.value = response.rows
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

function handleExport() {
   proxy.download('warrior/points/export', {
      ...proxy.addDateRange(queryParams.value, dateRange.value)
   }, `points_${new Date().getTime()}.xlsx`)
}

const adjustOpen = ref(false)
const adjustForm = ref({})
const adjustRules = {
   memberId: [{ required: true, message: "请选择会员", trigger: "change" }],
   points: [{ required: true, message: "积分变动不能为空", trigger: "blur" }]
}

function loadMembers() {
   allWtMember({ status: "0" }).then(res => {
      memberOptions.value = (res.data || []).map(item => ({
         value: item.memberId,
         label: `${item.nickname || item.mobile}（${item.mobile}）当前 ${item.points || 0} 分`
      }))
   })
}

function openAdjust() {
   adjustForm.value = { memberId: null, points: 10, title: "" }
   loadMembers()
   adjustOpen.value = true
}

function submitAdjust() {
   proxy.$refs["adjustRef"].validate(valid => {
      if (!valid) return
      if (!adjustForm.value.points) {
         proxy.$modal.msgWarning("积分变动不能为 0")
         return
      }
      adjustPoints(adjustForm.value).then(() => {
         proxy.$modal.msgSuccess("调整成功")
         adjustOpen.value = false
         getList()
      }).catch(() => {})
   })
}

getList()
</script>

<style scoped>
.points-hint {
   margin-top: 4px;
   color: #909399;
   font-size: 12px;
   line-height: 18px;
}
</style>
