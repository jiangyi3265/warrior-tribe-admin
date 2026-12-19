<template>
   <div class="app-container">
      <el-alert type="info" :closable="false" show-icon class="mb8"
         title="这里回答的是「谁在谁的推广码下面买的」">
         <template #default>
            微信昵称有两列：<b>当前昵称</b>取自会员资料，用户改名后会跟着变；
            <b>绑定时昵称</b>是扫码那一刻的快照，用户改名或注销后仍能还原当时是谁。
            对不上的时候以绑定时快照为准。
         </template>
      </el-alert>

      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="82px">
         <el-form-item label="买家昵称" prop="buyerNickname">
            <el-input v-model="queryParams.buyerNickname" placeholder="微信昵称" clearable style="width: 170px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="推广编号" prop="distributorNo">
            <el-input v-model="queryParams.distributorNo" placeholder="如 TG260903001" clearable style="width: 170px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="来源" prop="bindSource">
            <el-select v-model="queryParams.bindSource" placeholder="全部" clearable style="width: 130px">
               <el-option v-for="d in wt_dist_bind_source" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 120px">
               <el-option label="有效" value="0" />
               <el-option label="已解绑" value="1" />
            </el-select>
         </el-form-item>
         <el-form-item label="绑定时间">
            <el-date-picker v-model="dateRange" value-format="YYYY-MM-DD" type="daterange" range-separator="-"
               start-placeholder="开始" end-placeholder="结束" style="width: 240px" />
         </el-form-item>
         <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
         </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Link" v-hasPermi="['warrior:dist:audit']" @click="openAssign">
               指定归属
            </el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="info" plain icon="Document" @click="openLogs(null)">全部归属日志</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="list">
         <el-table-column label="买家（当前昵称）" min-width="150">
            <template #default="scope">
               <div class="who">
                  <el-avatar v-if="scope.row.memberAvatar" :size="24" :src="scope.row.memberAvatar" />
                  <span>{{ scope.row.memberNickname || '微信用户' }}</span>
               </div>
            </template>
         </el-table-column>
         <el-table-column label="绑定时昵称" prop="buyerNickname" min-width="140">
            <template #default="scope">
               <span :class="{ muted: !scope.row.buyerNickname }">{{ scope.row.buyerNickname || '未记录' }}</span>
            </template>
         </el-table-column>
         <el-table-column label="买家手机号" prop="memberMobile" width="130" />
         <el-table-column label="所属推广人" prop="distributorName" min-width="130">
            <template #default="scope">
               {{ scope.row.distributorName || '—' }}
               <div class="muted small">{{ scope.row.distributorNo }}</div>
            </template>
         </el-table-column>
         <el-table-column label="来源" width="110" align="center">
            <template #default="scope">
               <dict-tag :options="wt_dist_bind_source" :value="scope.row.bindSource" />
            </template>
         </el-table-column>
         <el-table-column label="扫的哪张码" prop="bindSceneCode" width="120">
            <template #default="scope">{{ scope.row.bindSceneCode || '—' }}</template>
         </el-table-column>
         <el-table-column label="订单数" prop="orderCount" width="80" align="center" />
         <el-table-column label="消费金额" width="110" align="right">
            <template #default="scope">￥{{ money(scope.row.paidAmount) }}</template>
         </el-table-column>
         <el-table-column label="绑定时间" prop="bindTime" width="160" />
         <el-table-column label="状态" width="90" align="center">
            <template #default="scope">
               <el-tag v-if="scope.row.status === '0'" type="success" size="small">有效</el-tag>
               <el-tag v-else type="info" size="small">已解绑</el-tag>
            </template>
         </el-table-column>
         <el-table-column label="操作" width="180" fixed="right">
            <template #default="scope">
               <el-button link type="primary" @click="openLogs(scope.row.memberId)">日志</el-button>
               <el-button link type="warning" v-hasPermi="['warrior:dist:audit']" @click="handleRebind(scope.row)">
                  改绑
               </el-button>
               <el-button v-if="scope.row.status === '0'" link type="danger" v-hasPermi="['warrior:dist:audit']"
                  @click="handleUnbind(scope.row)">解绑</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog :title="assignTitle" v-model="assignOpen" width="500px" append-to-body>
         <el-form :model="assignForm" label-width="96px">
            <el-form-item label="会员ID">
               <el-input v-model="assignForm.memberId" :disabled="assignForm.locked" placeholder="买家的会员ID" />
            </el-form-item>
            <el-form-item label="推广人ID">
               <el-input v-model="assignForm.distributorId" placeholder="目标推广人的ID" />
            </el-form-item>
            <el-form-item label="原因">
               <el-input v-model="assignForm.reason" type="textarea" :rows="2"
                  placeholder="必填。如：客服核实用户扫错了码，工单 #1234" />
            </el-form-item>
         </el-form>
         <el-alert type="warning" :closable="false"
            title="改绑只影响之后的新订单：绑定时间会刷新，历史订单仍算在原推广人名下，已产生的奖励不会被挪走。" />
         <template #footer>
            <el-button type="primary" :loading="assignLoading" @click="submitAssign">确 定</el-button>
            <el-button @click="assignOpen = false">取 消</el-button>
         </template>
      </el-dialog>

      <el-dialog title="归属操作日志" v-model="logsOpen" width="860px" append-to-body>
         <el-alert type="info" :closable="false" class="mb8"
            title="被拒绝的绑定尝试也在这里。用户问「我扫了他的码为什么没算给他」，答案就在结果码那一列。" />
         <el-table :data="logs" size="small" max-height="440">
            <el-table-column label="时间" prop="createTime" width="160" />
            <el-table-column label="买家" prop="memberNickname" width="120">
               <template #default="scope">{{ scope.row.memberNickname || '—' }}</template>
            </el-table-column>
            <el-table-column label="推广人" prop="distributorName" width="120">
               <template #default="scope">{{ scope.row.distributorName || '—' }}</template>
            </el-table-column>
            <el-table-column label="动作" prop="action" width="80" />
            <el-table-column label="结果码" prop="resultCode" width="140">
               <template #default="scope">
                  <el-tag :type="scope.row.resultCode === 'ok' ? 'success' : 'info'" size="small">
                     {{ scope.row.resultCode }}
                  </el-tag>
               </template>
            </el-table-column>
            <el-table-column label="说明" prop="detail" show-overflow-tooltip />
            <el-table-column label="原因" prop="reason" show-overflow-tooltip width="150" />
            <el-table-column label="操作人" prop="operator" width="90" />
         </el-table>
      </el-dialog>
   </div>
</template>

<script setup name="WtDistRelation">
import { listRelation, assignRelation, unbindRelation, listRelationLogs } from "@/api/warrior/promo"

const { proxy } = getCurrentInstance()
const { wt_dist_bind_source } = proxy.useDict("wt_dist_bind_source")

const list = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const dateRange = ref([])

const assignOpen = ref(false)
const assignLoading = ref(false)
const assignTitle = ref("指定归属")
const assignForm = ref({ memberId: "", distributorId: "", reason: "", locked: false })

const logsOpen = ref(false)
const logs = ref([])

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      buyerNickname: null,
      distributorNo: null,
      bindSource: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function money(value) {
   return Number(value || 0).toFixed(2)
}

function getList() {
   loading.value = true
   listRelation(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      list.value = response.rows
      total.value = response.total
   }).catch(() => { }).finally(() => { loading.value = false })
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

function openAssign() {
   assignTitle.value = "指定归属"
   assignForm.value = { memberId: "", distributorId: "", reason: "", locked: false }
   assignOpen.value = true
}

function handleRebind(row) {
   assignTitle.value = "改绑归属"
   assignForm.value = {
      memberId: String(row.memberId),
      distributorId: "",
      reason: "",
      locked: true
   }
   assignOpen.value = true
}

function submitAssign() {
   if (!assignForm.value.memberId || !assignForm.value.distributorId) {
      proxy.$modal.msgError("请填写会员ID和推广人ID")
      return
   }
   if (!assignForm.value.reason) {
      proxy.$modal.msgError("请填写原因，这条操作会进审计日志")
      return
   }
   assignLoading.value = true
   assignRelation(assignForm.value).then(() => {
      assignOpen.value = false
      proxy.$modal.msgSuccess("已保存")
      getList()
   }).catch(() => { }).finally(() => { assignLoading.value = false })
}

function handleUnbind(row) {
   proxy.$prompt("解绑后这个买家之后的订单不再算给任何推广人。请填写原因", "解除归属")
      .then(({ value }) => unbindRelation({ memberId: row.memberId, reason: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已解绑") })
      .catch(() => { })
}

function openLogs(memberId) {
   listRelationLogs(memberId ? { memberId } : {}).then(res => {
      logs.value = res.data || []
      logsOpen.value = true
   })
}

getList()
</script>

<style scoped>
.who {
   display: flex;
   align-items: center;
   gap: 6px;
}

.muted {
   color: #909399;
}

.small {
   font-size: 12px;
}

.mb8 {
   margin-bottom: 8px;
}
</style>
