<template>
   <div class="app-container">
      <el-row :gutter="12" class="summary-row">
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">累计发生</div>
               <div class="summary-value">￥{{ money(summary.totalAmount) }}</div>
               <div class="summary-hint">{{ summary.totalCount || 0 }} 笔</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">待结算</div>
               <div class="summary-value warn">￥{{ money(summary.pendingAmount) }}</div>
               <div class="summary-hint">冷静期内，退款会原路冲回</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">可提现</div>
               <div class="summary-value ok">￥{{ money(summary.availableAmount) }}</div>
               <div class="summary-hint">平台当前的实际负债</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">已冲回</div>
               <div class="summary-value danger">￥{{ money(summary.reversedAmount) }}</div>
               <div class="summary-hint">退款导致</div>
            </div>
         </el-col>
      </el-row>

      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="82px">
         <el-form-item label="商户单号" prop="outTradeNo">
            <el-input v-model="queryParams.outTradeNo" placeholder="订单／报名编号" clearable style="width: 190px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="推广编号" prop="distributorNo">
            <el-input v-model="queryParams.distributorNo" placeholder="如 TG260903001" clearable style="width: 170px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="业务类型" prop="businessType">
            <el-select v-model="queryParams.businessType" placeholder="全部" clearable style="width: 130px">
               <el-option v-for="d in wt_payment_business" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="层级" prop="level">
            <el-select v-model="queryParams.level" placeholder="全部" clearable style="width: 120px">
               <el-option v-for="d in wt_dist_level" :key="d.value" :label="d.label" :value="Number(d.value)" />
            </el-select>
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 120px">
               <el-option v-for="d in wt_dist_comm_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="产生时间">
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
            <el-button type="primary" plain icon="Search" @click="traceOpen = true">单笔链路排查</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="RefreshRight" :loading="accrueLoading" @click="openAccrue">
               手工补算
            </el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="DataAnalysis" :loading="reconcileLoading" @click="handleReconcile">
               账实核对
            </el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="info" plain icon="WarningFilled" @click="openIneligible">未计奖订单</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="success" plain icon="Download" @click="handleExport">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="list">
         <el-table-column label="奖励单号" prop="commissionNo" width="180" show-overflow-tooltip />
         <el-table-column label="推广人" min-width="130">
            <template #default="scope">
               {{ scope.row.distributorName || '—' }}
               <div class="muted small">{{ scope.row.distributorNo }}</div>
            </template>
         </el-table-column>
         <el-table-column label="层级" width="90" align="center">
            <template #default="scope">
               <dict-tag :options="wt_dist_level" :value="String(scope.row.level)" />
            </template>
         </el-table-column>
         <el-table-column label="买家微信名" prop="buyerNickname" min-width="120" />
         <el-table-column label="来源" min-width="140" show-overflow-tooltip>
            <template #default="scope">
               <div>{{ scope.row.bizName || '—' }}</div>
               <div class="muted small">{{ scope.row.outTradeNo }}</div>
            </template>
         </el-table-column>
         <el-table-column label="计奖基数" width="100" align="right">
            <template #default="scope">￥{{ money(scope.row.baseAmount) }}</template>
         </el-table-column>
         <el-table-column label="比例" width="80" align="center">
            <template #default="scope">{{ percent(scope.row.rate) }}</template>
         </el-table-column>
         <el-table-column label="奖励金额" width="100" align="right">
            <template #default="scope">
               <b>￥{{ money(scope.row.amount) }}</b>
               <div v-if="Number(scope.row.reversedAmount) > 0" class="danger small">
                  -{{ money(scope.row.reversedAmount) }}
               </div>
            </template>
         </el-table-column>
         <el-table-column label="状态" width="100" align="center">
            <template #default="scope">
               <dict-tag :options="wt_dist_comm_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="产生时间" prop="createTime" width="160" />
         <el-table-column label="操作" width="120" fixed="right">
            <template #default="scope">
               <el-button link type="primary" @click="doTrace(scope.row.outTradeNo)">链路</el-button>
               <el-button link type="info" @click="openAccountLogs(scope.row)">流水</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <!-- 单笔链路：下单快照 + 各级奖励，回答「这单为什么没算钱」 -->
      <el-dialog title="单笔推广链路排查" v-model="traceOpen" width="820px" append-to-body>
         <el-form :inline="true">
            <el-form-item label="商户单号">
               <el-input v-model="traceNo" placeholder="订单号／报名编号" style="width: 260px"
                  @keyup.enter="doTrace(traceNo)" />
            </el-form-item>
            <el-form-item>
               <el-button type="primary" :loading="traceLoading" @click="doTrace(traceNo)">查询</el-button>
            </el-form-item>
         </el-form>

         <template v-if="traceLoaded">
            <el-alert v-if="!trace.snapshot" type="warning" :closable="false" show-icon
               title="这一单没有推广快照：下单时推广功能未开启，或者这笔交易早于功能上线。" />
            <template v-else>
               <el-alert v-if="trace.snapshot.eligible !== '1'" type="info" :closable="false" show-icon class="mb8"
                  :title="'这一单不参与计奖，原因：' + reasonText(trace.snapshot.ineligibleReason)" />
               <el-descriptions :column="3" border size="small">
                  <el-descriptions-item label="买家">{{ trace.snapshot.buyerNickname }}</el-descriptions-item>
                  <el-descriptions-item label="计奖基数">￥{{ money(trace.snapshot.amount) }}</el-descriptions-item>
                  <el-descriptions-item label="计奖层级">{{ trace.snapshot.maxLevel }}</el-descriptions-item>
                  <el-descriptions-item label="比例合计">{{ percent(trace.snapshot.totalRate) }}</el-descriptions-item>
                  <el-descriptions-item label="规则版本">v{{ trace.snapshot.configVersion }}</el-descriptions-item>
                  <el-descriptions-item label="下单时间">{{ trace.snapshot.createTime }}</el-descriptions-item>
                  <el-descriptions-item label="归属链路" :span="3">{{ trace.snapshot.chainPath || '—' }}</el-descriptions-item>
               </el-descriptions>
            </template>

            <div class="section-title">各级奖励</div>
            <el-table :data="trace.commissions || []" size="small">
               <el-table-column label="层级" prop="level" width="70" align="center" />
               <el-table-column label="推广人ID" prop="distributorId" width="100" />
               <el-table-column label="比例" width="80" align="center">
                  <template #default="scope">{{ percent(scope.row.rate) }}</template>
               </el-table-column>
               <el-table-column label="金额" width="100" align="right">
                  <template #default="scope">￥{{ money(scope.row.amount) }}</template>
               </el-table-column>
               <el-table-column label="已冲回" width="100" align="right">
                  <template #default="scope">￥{{ money(scope.row.reversedAmount) }}</template>
               </el-table-column>
               <el-table-column label="状态" width="100" align="center">
                  <template #default="scope">
                     <dict-tag :options="wt_dist_comm_status" :value="scope.row.status" />
                  </template>
               </el-table-column>
               <el-table-column label="说明" prop="reason" show-overflow-tooltip />
            </el-table>
            <el-empty v-if="!(trace.commissions || []).length" description="这一单还没有产生任何奖励" :image-size="70" />
         </template>
      </el-dialog>

      <!--
         「我朋友明明是扫我的码买的，为什么没算给我」——这是上线后最高频的客服问题。
         逐单去链路排查太慢，这里直接把所有没计奖的单子和原因列出来。
      -->
      <el-dialog title="未计奖订单" v-model="ineligibleOpen" width="900px" append-to-body>
         <el-alert type="info" :closable="false" class="mb8"
            title="这些订单下单时就没有产生推广奖励。原因列写明了当时的判定依据，可以直接回复用户。" />
         <el-table :data="ineligibleRows" size="small" max-height="440">
            <el-table-column label="下单时间" prop="createTime" width="160" />
            <el-table-column label="买家" prop="buyerNickname" min-width="120" />
            <el-table-column label="业务" width="90" align="center">
               <template #default="scope">
                  <dict-tag :options="wt_payment_business" :value="scope.row.businessType" />
               </template>
            </el-table-column>
            <el-table-column label="商户单号" prop="outTradeNo" min-width="180" show-overflow-tooltip>
               <template #default="scope">{{ scope.row.outTradeNo || '（未发起支付）' }}</template>
            </el-table-column>
            <el-table-column label="金额" width="100" align="right">
               <template #default="scope">￥{{ money(scope.row.amount) }}</template>
            </el-table-column>
            <el-table-column label="不计奖的原因" min-width="220">
               <template #default="scope">{{ reasonText(scope.row.ineligibleReason) }}</template>
            </el-table-column>
         </el-table>
         <el-empty v-if="!ineligibleRows.length" description="没有未计奖的订单" :image-size="70" />
      </el-dialog>

      <el-dialog title="账户资金流水" v-model="logsOpen" width="900px" append-to-body>
         <el-alert type="info" :closable="false" class="mb8"
            title="每一次余额变动都在这里，五个桶各自独立记账：待结算 / 可提现 / 提现冻结 / 风控冻结 / 已发放。" />
         <el-table :data="accountLogs" size="small" max-height="440">
            <el-table-column label="时间" prop="createTime" width="160" />
            <el-table-column label="动作" prop="action" width="90" />
            <el-table-column label="待结算" width="90" align="right">
               <template #default="scope">{{ delta(scope.row.deltaPending) }}</template>
            </el-table-column>
            <el-table-column label="可提现" width="90" align="right">
               <template #default="scope">{{ delta(scope.row.deltaAvailable) }}</template>
            </el-table-column>
            <el-table-column label="提现冻结" width="90" align="right">
               <template #default="scope">{{ delta(scope.row.deltaFrozenWithdraw) }}</template>
            </el-table-column>
            <el-table-column label="风控冻结" width="90" align="right">
               <template #default="scope">{{ delta(scope.row.deltaFrozenRisk) }}</template>
            </el-table-column>
            <el-table-column label="已发放" width="90" align="right">
               <template #default="scope">{{ delta(scope.row.deltaWithdrawn) }}</template>
            </el-table-column>
            <el-table-column label="欠款" width="90" align="right">
               <template #default="scope">{{ delta(scope.row.deltaDebt) }}</template>
            </el-table-column>
            <el-table-column label="说明" prop="reason" show-overflow-tooltip />
         </el-table>
      </el-dialog>
   </div>
</template>

<script setup name="WtDistCommission">
import {
   listCommission, accrueCommission, traceCommission, listAccountLogs, reconcileDist,
   getDistSummary, listSnapshot
} from "@/api/warrior/promo"

const { proxy } = getCurrentInstance()
const { wt_dist_comm_status, wt_dist_level, wt_payment_business } =
   proxy.useDict("wt_dist_comm_status", "wt_dist_level", "wt_payment_business")

const list = ref([])
const summary = ref({})
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const dateRange = ref([])

const traceOpen = ref(false)
const traceNo = ref("")
const trace = ref({})
const traceLoading = ref(false)
const traceLoaded = ref(false)

const accrueLoading = ref(false)
const reconcileLoading = ref(false)
const logsOpen = ref(false)
const accountLogs = ref([])
const ineligibleOpen = ref(false)
const ineligibleRows = ref([])

const REASON_TEXT = {
   no_relation: "这个买家当时没有推广归属",
   self_purchase: "买家就是推广人自己",
   zero_amount: "订单金额为 0",
   biz_excluded: "该业务类型未开放推广，或没有配置比例",
   bind_after_pay: "归属是在支付之后才绑定的",
   feature_disabled: "下单时推广功能未开启"
}

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      outTradeNo: null,
      distributorNo: null,
      businessType: null,
      level: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function money(value) {
   return Number(value || 0).toFixed(2)
}

function percent(rate) {
   return (Number(rate || 0) * 100).toFixed(2).replace(/\.?0+$/, "") + "%"
}

function delta(value) {
   const n = Number(value || 0)
   if (n === 0) return "—"
   return (n > 0 ? "+" : "") + n.toFixed(2)
}

function reasonText(code) {
   return REASON_TEXT[code] || code || "未记录"
}

function getList() {
   loading.value = true
   listCommission(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      list.value = response.rows
      total.value = response.total
   }).catch(() => { }).finally(() => { loading.value = false })
   getDistSummary({
      beginTime: dateRange.value && dateRange.value[0],
      endTime: dateRange.value && dateRange.value[1]
   }).then(res => { summary.value = (res.data && res.data.commission) || {} }).catch(() => { })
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

function doTrace(outTradeNo) {
   if (!outTradeNo) {
      proxy.$modal.msgError("请填写商户单号")
      return
   }
   traceNo.value = outTradeNo
   traceOpen.value = true
   traceLoading.value = true
   traceCommission(outTradeNo).then(res => {
      trace.value = res.data || {}
      traceLoaded.value = true
   }).catch(() => { }).finally(() => { traceLoading.value = false })
}

/** 补算是幂等的：已经算过的层级不会重复产生，可以放心点第二次 */
function openAccrue() {
   proxy.$prompt("填写商户单号，会按下单时的快照重新计算这一单的奖励。已经算过的不会重复产生。",
      "手工补算推广奖励", { inputPlaceholder: "订单号／报名编号" })
      .then(({ value }) => {
         accrueLoading.value = true
         return accrueCommission({ outTradeNo: value })
      })
      .then(res => { proxy.$modal.msgSuccess(res.msg || "补算完成"); getList() })
      .catch(() => { })
      .finally(() => { accrueLoading.value = false })
}

/**
 * 账实核对：拿奖励明细重算一遍和账户表比。
 * 对不上时只报不改——差额如果是账户被多加了钱而且已经提走，自动改账会把证据抹掉。
 */
function handleReconcile() {
   reconcileLoading.value = true
   reconcileDist().then(res => {
      const count = (res.data && res.data.mismatchedCount) || 0
      if (count === 0) {
         proxy.$modal.msgSuccess("账实一致，没有发现差异")
      } else {
         proxy.$modal.alertError(
            `发现 ${count} 个推广人账实不符，已写入服务端告警日志（关键字 WARRIOR_COMMISSION_ALERT）。` +
            "系统不会自动改账，请人工核对后处理。"
         )
      }
   }).catch(() => { }).finally(() => { reconcileLoading.value = false })
}

function openIneligible() {
   listSnapshot({ eligible: "0", pageNum: 1, pageSize: 100 }).then(res => {
      ineligibleRows.value = (res.data && res.data.rows) || []
      ineligibleOpen.value = true
   })
}

function openAccountLogs(row) {
   listAccountLogs(row.distributorId, { pageNum: 1, pageSize: 100 }).then(res => {
      accountLogs.value = (res.data && res.data.rows) || []
      logsOpen.value = true
   })
}

function handleExport() {
   proxy.download("warrior/dist/commission/export",
      { ...queryParams.value }, `推广奖励_${new Date().getTime()}.xlsx`)
}

getList()
</script>

<style scoped>
.summary-row {
   margin-bottom: 12px;
}

.summary-card {
   background: #fff;
   border: 1px solid #ebeef5;
   border-radius: 6px;
   padding: 12px 14px;
   margin-bottom: 10px;
}

.summary-label {
   font-size: 13px;
   color: #909399;
}

.summary-value {
   font-size: 22px;
   font-weight: 600;
   margin: 4px 0;
}

.summary-value.ok {
   color: #67c23a;
}

.summary-value.warn {
   color: #e6a23c;
}

.summary-value.danger {
   color: #f56c6c;
}

.summary-hint {
   font-size: 12px;
   color: #c0c4cc;
}

.section-title {
   margin: 16px 0 8px;
   font-weight: 600;
   color: #303133;
}

.muted {
   color: #909399;
}

.small {
   font-size: 12px;
}

.danger {
   color: #f56c6c;
}

.mb8 {
   margin-bottom: 8px;
}
</style>
