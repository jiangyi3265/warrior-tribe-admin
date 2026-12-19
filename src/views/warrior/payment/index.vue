<template>
   <div class="app-container">
      <!-- 财务口径：实收/已退/异常，跟首页的「订单金额」口径一致 -->
      <el-row :gutter="12" class="summary-row">
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">实收金额</div>
               <div class="summary-value ok">￥{{ money(summary.paidAmount) }}</div>
               <div class="summary-hint">{{ summary.paidCount || 0 }} 笔已支付</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">已退金额</div>
               <div class="summary-value warn">￥{{ money(summary.refundedAmount) }}</div>
               <div class="summary-hint">{{ summary.refundedCount || 0 }} 笔已退款</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">净收入</div>
               <div class="summary-value">￥{{ money(Number(summary.paidAmount || 0) - Number(summary.refundedAmount || 0)) }}</div>
               <div class="summary-hint">实收 − 已退</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card" :class="{ alert: Number(summary.failedCount) > 0 }">
               <div class="summary-label">入账异常</div>
               <div class="summary-value danger">{{ summary.failedCount || 0 }}</div>
               <div class="summary-hint">已收款但业务未更新</div>
            </div>
         </el-col>
      </el-row>

      <el-alert v-if="Number(summary.failedCount) > 0" type="error" :closable="false" show-icon class="mb8"
         title="有已收款但业务单据未更新的流水，请逐笔补单或退款">
         <template #default>
            微信侧已经收到钱，但订单／报名没能改状态（常见于用户先取消再付款）。
            这些钱必须人工处置：能补单就补单，补不了就退款，不能放着不管。
         </template>
      </el-alert>

      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="82px">
         <el-form-item label="商户单号" prop="outTradeNo">
            <el-input v-model="queryParams.outTradeNo" placeholder="订单／报名编号" clearable style="width: 200px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="微信单号" prop="transactionId">
            <el-input v-model="queryParams.transactionId" placeholder="微信支付订单号" clearable style="width: 200px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="业务类型" prop="businessType">
            <el-select v-model="queryParams.businessType" placeholder="全部" clearable style="width: 140px">
               <el-option v-for="d in wt_payment_business" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px">
               <el-option v-for="d in wt_payment_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="创建时间">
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
            <el-button type="danger" plain icon="Warning" @click="showFailedOnly"
               v-hasPermi="['warrior:payment:query']">只看入账异常</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Refresh" :loading="schedulerLoading" @click="handleRunScheduler"
               v-hasPermi="['warrior:payment:handle']">立即执行闭环任务</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport"
               v-hasPermi="['warrior:payment:export']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="paymentList" :row-class-name="rowClass">
         <el-table-column label="商户单号" prop="outTradeNo" width="210" show-overflow-tooltip />
         <el-table-column label="业务" prop="businessType" width="100">
            <template #default="scope"><dict-tag :options="wt_payment_business" :value="scope.row.businessType" /></template>
         </el-table-column>
         <el-table-column label="会员" width="150" show-overflow-tooltip>
            <template #default="scope">
               <span>{{ scope.row.memberNickname || '—' }}</span>
               <span class="muted"> {{ maskMobile(scope.row.memberMobile) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="应付" width="100" align="right">
            <template #default="scope">￥{{ money(scope.row.amount) }}</template>
         </el-table-column>
         <el-table-column label="已退" width="100" align="right">
            <template #default="scope">
               <span :class="{ warn: Number(scope.row.refundAmount) > 0 }">
                  {{ Number(scope.row.refundAmount) > 0 ? '￥' + money(scope.row.refundAmount) : '—' }}
               </span>
            </template>
         </el-table-column>
         <el-table-column label="状态" width="100" align="center">
            <template #default="scope"><dict-tag :options="wt_payment_status" :value="scope.row.status" /></template>
         </el-table-column>
         <el-table-column label="失败原因" prop="failReason" min-width="180" show-overflow-tooltip>
            <template #default="scope"><span class="danger-text">{{ scope.row.failReason || '' }}</span></template>
         </el-table-column>
         <el-table-column label="微信单号" prop="transactionId" width="200" show-overflow-tooltip />
         <el-table-column label="支付时间" prop="paidTime" width="165">
            <template #default="scope"><span>{{ parseTime(scope.row.paidTime) }}</span></template>
         </el-table-column>
         <el-table-column label="操作" width="170" fixed="right">
            <template #default="scope">
               <el-button link type="primary" v-if="scope.row.status === '5'" @click="handleRetry(scope.row)"
                  v-hasPermi="['warrior:payment:handle']">补单</el-button>
               <el-button link type="danger" v-if="scope.row.status === '1' || scope.row.status === '5'"
                  @click="openRefund(scope.row)" v-hasPermi="['warrior:payment:handle']">退款</el-button>
               <el-button link type="info" @click="handleQueryTrade(scope.row)"
                  v-hasPermi="['warrior:payment:query']">查单</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog title="发起退款" v-model="refundOpen" width="470px" append-to-body>
         <el-form ref="refundRef" :model="refundForm" :rules="refundRules" label-width="96px">
            <el-form-item label="商户单号"><span>{{ refundForm.outTradeNo }}</span></el-form-item>
            <el-form-item label="实付金额">
               <span class="summary-value ok">￥{{ money(refundForm.amount) }}</span>
            </el-form-item>
            <el-form-item label="退款金额" prop="refundAmount">
               <el-input-number v-model="refundForm.refundAmount" :min="0.01" :max="Number(refundForm.amount || 0)"
                  :precision="2" :step="1" controls-position="right" style="width: 100%" />
               <div class="form-tip">默认全额退。部分退款只退差价，不回补库存名额。</div>
            </el-form-item>
            <el-form-item label="退款原因" prop="reason">
               <el-input v-model="refundForm.reason" type="textarea" :rows="2" maxlength="80" show-word-limit />
            </el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="danger" :loading="refundLoading" @click="submitRefund">确认退款</el-button>
               <el-button @click="refundOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>
   </div>
</template>

<script setup name="WtPayment">
import { listPayments, getPaymentSummary, retrySettlement, queryTradeState, refundByTradeNo, runScheduler } from "@/api/warrior/ops"

const { proxy } = getCurrentInstance()
const { wt_payment_status, wt_payment_business } = proxy.useDict("wt_payment_status", "wt_payment_business")

const paymentList = ref([])
const summary = ref({})
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const dateRange = ref([])
const schedulerLoading = ref(false)

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      outTradeNo: null,
      transactionId: null,
      businessType: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function money(value) {
   return Number(value || 0).toFixed(2)
}

/** 列表里的手机号只做展示，统一脱敏 */
function maskMobile(mobile) {
   if (!mobile || mobile.length < 11) return ""
   return mobile.slice(0, 3) + "****" + mobile.slice(7)
}

function rowClass({ row }) {
   return row.status === "5" ? "row-alert" : ""
}

function getList() {
   loading.value = true
   listPayments(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      paymentList.value = response.rows
      total.value = response.total
   }).catch(() => { }).finally(() => { loading.value = false })
   getPaymentSummary({
      beginTime: dateRange.value && dateRange.value[0],
      endTime: dateRange.value && dateRange.value[1]
   }).then(res => { summary.value = res.data || {} }).catch(() => { })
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

function showFailedOnly() {
   queryParams.value.status = "5"
   handleQuery()
}

/** 补单：重新把已收的钱应用到业务单据上 */
function handleRetry(row) {
   proxy.$modal.confirm("将重新把这笔已收款应用到业务单据（订单／报名）。确认补单吗？").then(function () {
      return retrySettlement(row.outTradeNo)
   }).then(() => {
      proxy.$modal.msgSuccess("补单成功，业务单据已更新")
      getList()
   }).catch(() => { })
}

function handleQueryTrade(row) {
   queryTradeState(row.outTradeNo).then(res => {
      // 后端以前用 success(字符串) 返回，结果落在 msg 里，这里读 data 永远是 undefined。
      const data = res.data || {}
      proxy.$modal.msgSuccess("微信侧状态：" + (data.stateText || data.state || "查不到"))
   })
}

function handleRunScheduler() {
   proxy.$modal.confirm(
      "将立即执行一轮后台任务：超时关单、名额释放、赛事活动状态流转、自动确认收货、支付对账，" +
      "以及推广奖励结算、补算、账实核对和推广码补生成。" +
      "其中「推广奖励结算」会把满足条件的奖励转成可提现。确认执行吗？"
   ).then(() => {
      schedulerLoading.value = true
      return runScheduler()
   }).then(res => {
      proxy.$modal.msgSuccess(res.data || "执行完成")
      getList()
   }).catch(() => { }).finally(() => { schedulerLoading.value = false })
}

const refundOpen = ref(false)
const refundLoading = ref(false)
const refundForm = ref({})
const refundRules = {
   refundAmount: [{ required: true, message: "请填写退款金额", trigger: "blur" }],
   reason: [{ required: true, message: "请填写退款原因", trigger: "blur" }]
}

function openRefund(row) {
   refundForm.value = {
      businessType: row.businessType,
      businessId: row.businessId,
      outTradeNo: row.outTradeNo,
      amount: row.amount,
      refundAmount: Number(row.amount || 0),
      reason: "后台发起退款"
   }
   refundOpen.value = true
}

function submitRefund() {
   proxy.$refs["refundRef"].validate(valid => {
      if (!valid) return
      const paid = Number(refundForm.value.amount || 0)
      const back = Number(refundForm.value.refundAmount || 0)
      const full = back >= paid
      refundLoading.value = true
      // 这里必须按商户单号退：入账异常的单子业务态已经变了（订单被取消之类），
      // 走 /warrior/ops/refund 会在业务校验那步就被拦住，运营就没有出口了。
      refundByTradeNo({
         outTradeNo: refundForm.value.outTradeNo,
         reason: refundForm.value.reason,
         refundAmount: full ? null : back
      }).then(() => {
         proxy.$modal.msgSuccess("退款申请已提交，最终以微信退款结果通知为准")
         refundOpen.value = false
         getList()
      }).catch(() => { }).finally(() => { refundLoading.value = false })
   })
}

function handleExport() {
   proxy.download("warrior/ops/payment/export", {
      ...proxy.addDateRange(queryParams.value, dateRange.value)
   }, `payment_${new Date().getTime()}.xlsx`)
}

getList()
</script>

<style scoped>
.summary-row { margin-bottom: 12px; }
.summary-card {
   padding: 14px 16px;
   border: 1px solid var(--el-border-color-light);
   border-radius: 4px;
   background: var(--el-bg-color-overlay);
}
.summary-card.alert { border-color: var(--el-color-danger); }
.summary-label { color: var(--el-text-color-secondary); font-size: 13px; }
.summary-value { margin-top: 6px; font-size: 24px; font-weight: 600; font-variant-numeric: tabular-nums; }
.summary-value.ok { color: var(--el-color-success); }
.summary-value.warn { color: var(--el-color-warning); }
.summary-value.danger { color: var(--el-color-danger); }
.summary-hint { margin-top: 4px; color: var(--el-text-color-placeholder); font-size: 12px; }
.muted { color: var(--el-text-color-placeholder); font-size: 12px; }
.warn { color: var(--el-color-warning); }
.danger-text { color: var(--el-color-danger); font-size: 12px; }
.form-tip { margin-top: 4px; color: var(--el-text-color-secondary); font-size: 12px; line-height: 18px; }
:deep(.row-alert) { background: var(--el-color-danger-light-9) !important; }
</style>
