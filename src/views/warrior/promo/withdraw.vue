<template>
   <div class="app-container">
      <el-alert v-if="dualApproval" type="warning" :closable="false" show-icon class="mb8"
         title="打款是线下转账，审核人和打款人必须是两个人">
         <template #default>
            「提现审核」和「提现打款」是两个独立权限，服务端还会再挡一次：
            登记打款时如果操作人和审核人相同，数据库那一步会直接拒绝。
            打款凭证号（银行流水号）必填且全局唯一，同一笔转账不能核销两张提现单。
            <b>如果团队只有一个管理员账号</b>，请先在「系统管理 → 用户管理」建一个账号并勾上
            「推广财务」角色，否则钱打不出去。
         </template>
      </el-alert>
      <el-alert v-else type="error" :closable="false" show-icon class="mb8"
         title="当前已关闭双人复核，同一个人可以既审核又打款">
         <template #default>
            这是为「团队只有一个管理员账号」准备的降级模式。每一笔单人完成的打款都会在
            「打款人」那一列标上<b>单人</b>，并写进服务端告警日志，事后可以筛查。
            建好第二个账号后，请把 <code>warrior.distribution.dual-approval</code> 调回 true。
         </template>
      </el-alert>

      <el-row :gutter="12" class="summary-row">
         <el-col :xs="12" :sm="6">
            <div class="summary-card" :class="{ alert: Number(summary.pendingCount) > 0 }">
               <div class="summary-label">待审核</div>
               <div class="summary-value warn">{{ summary.pendingCount || 0 }}</div>
               <div class="summary-hint">￥{{ money(summary.pendingAmount) }}</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">待打款</div>
               <div class="summary-value">{{ summary.payingCount || 0 }}</div>
               <div class="summary-hint">已通过审核，等财务转账</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">累计已打款</div>
               <div class="summary-value ok">￥{{ money(summary.paidAmount) }}</div>
               <div class="summary-hint">实发金额合计</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">平台负债</div>
               <div class="summary-value">￥{{ money(liability) }}</div>
               <div class="summary-hint">待结算 + 可提现 + 冻结</div>
            </div>
         </el-col>
      </el-row>

      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="82px">
         <el-form-item label="提现单号" prop="withdrawNo">
            <el-input v-model="queryParams.withdrawNo" placeholder="提现单号" clearable style="width: 190px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="推广编号" prop="distributorNo">
            <el-input v-model="queryParams.distributorNo" placeholder="如 TG260903001" clearable style="width: 170px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="凭证号" prop="payVoucher">
            <el-input v-model="queryParams.payVoucher" placeholder="银行流水号" clearable style="width: 170px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px">
               <el-option v-for="d in wt_dist_wd_status" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="申请时间">
            <el-date-picker v-model="dateRange" value-format="YYYY-MM-DD" type="daterange" range-separator="-"
               start-placeholder="开始" end-placeholder="结束" style="width: 240px" />
         </el-form-item>
         <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
            <el-button link type="warning" @click="showPendingOnly">只看待审核</el-button>
         </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" v-hasPermi="['warrior:dist:withdraw']"
               @click="handleExport">导出打款清单</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="list" :row-class-name="rowClass">
         <el-table-column label="提现单号" prop="withdrawNo" width="180" show-overflow-tooltip />
         <el-table-column label="推广人" min-width="130">
            <template #default="scope">
               {{ scope.row.distributorName || '—' }}
               <div class="muted small">{{ scope.row.distributorNo }}</div>
            </template>
         </el-table-column>
         <el-table-column label="手机号" prop="memberMobile" width="130" />
         <el-table-column label="申请金额" width="110" align="right">
            <template #default="scope">￥{{ money(scope.row.amount) }}</template>
         </el-table-column>
         <el-table-column label="手续费/税" width="110" align="right">
            <template #default="scope">
               ￥{{ money(Number(scope.row.feeAmount || 0) + Number(scope.row.taxAmount || 0)) }}
            </template>
         </el-table-column>
         <el-table-column label="实发金额" width="110" align="right">
            <template #default="scope"><b>￥{{ money(scope.row.realAmount) }}</b></template>
         </el-table-column>
         <el-table-column label="状态" width="110" align="center">
            <template #default="scope">
               <dict-tag :options="wt_dist_wd_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="审核人" prop="auditBy" width="100">
            <template #default="scope">{{ scope.row.auditBy || '—' }}</template>
         </el-table-column>
         <el-table-column label="打款人" prop="payBy" width="118">
            <template #default="scope">
               {{ scope.row.payBy || '—' }}
               <!-- 关掉双人复核后，单人完成的那些必须一眼能挑出来 -->
               <el-tag v-if="scope.row.singleOperator === '1'" type="warning" size="small" class="ml4">
                  单人
               </el-tag>
            </template>
         </el-table-column>
         <el-table-column label="凭证号" prop="payVoucher" width="140" show-overflow-tooltip>
            <template #default="scope">{{ scope.row.payVoucher || '—' }}</template>
         </el-table-column>
         <el-table-column label="申请时间" prop="createTime" width="160" />
         <el-table-column label="操作" width="240" fixed="right">
            <template #default="scope">
               <el-button link type="primary" v-hasPermi="['warrior:dist:withdraw']" @click="openDetail(scope.row)">
                  收款信息
               </el-button>
               <template v-if="scope.row.status === '0'">
                  <el-button link type="success" v-hasPermi="['warrior:dist:wdaudit']" @click="handleApprove(scope.row)">
                     通过
                  </el-button>
                  <el-button link type="danger" v-hasPermi="['warrior:dist:wdaudit']" @click="handleReject(scope.row)">
                     驳回
                  </el-button>
               </template>
               <el-button v-else-if="scope.row.status === '1'" link type="warning" v-hasPermi="['warrior:dist:pay']"
                  @click="handleStartPaying(scope.row)">领单打款</el-button>
               <template v-else-if="scope.row.status === '2'">
                  <el-button link type="success" v-hasPermi="['warrior:dist:pay']" @click="handlePaid(scope.row)">
                     登记凭证
                  </el-button>
                  <el-button link type="danger" v-hasPermi="['warrior:dist:pay']" @click="handleFailed(scope.row)">
                     打款失败
                  </el-button>
               </template>
               <el-button v-else-if="scope.row.status === '3'" link type="warning"
                  v-hasPermi="['warrior:dist:pay']" @click="handleRevoke(scope.row)">
                  撤销打款
               </el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog title="收款信息" v-model="detailOpen" width="520px" append-to-body>
         <el-alert type="info" :closable="false" class="mb8"
            title="这一次查看已记入操作日志。收款信息是申请时的快照，用户之后改了账号也不影响这张单。" />
         <el-descriptions :column="1" border v-if="detail">
            <el-descriptions-item label="提现单号">{{ detail.withdrawNo }}</el-descriptions-item>
            <el-descriptions-item label="推广人">{{ detail.distributorName }}（{{ detail.distributorNo }}）</el-descriptions-item>
            <el-descriptions-item label="收款户名">{{ detail.payeeName || '未填写' }}</el-descriptions-item>
            <el-descriptions-item label="收款账号">{{ detail.payeeAccount || '未填写' }}</el-descriptions-item>
            <el-descriptions-item label="开户行">{{ detail.payeeBank || '—' }}</el-descriptions-item>
            <el-descriptions-item label="申请金额">￥{{ money(detail.amount) }}</el-descriptions-item>
            <el-descriptions-item label="实发金额">￥{{ money(detail.realAmount) }}</el-descriptions-item>
            <el-descriptions-item label="审核人 / 打款人">
               {{ detail.auditBy || '—' }} / {{ detail.payBy || '—' }}
            </el-descriptions-item>
            <el-descriptions-item label="打款凭证">{{ detail.payVoucher || '—' }}</el-descriptions-item>
         </el-descriptions>
      </el-dialog>

      <el-dialog title="审核通过" v-model="approveOpen" width="440px" append-to-body>
         <el-form :model="approveForm" label-width="96px">
            <el-form-item label="申请金额">￥{{ money(approveForm.amount) }}</el-form-item>
            <el-form-item label="手续费">
               <el-input v-model="approveForm.feeAmount" placeholder="0.00" />
            </el-form-item>
            <el-form-item label="代扣税">
               <el-input v-model="approveForm.taxAmount" placeholder="0.00" />
            </el-form-item>
            <el-form-item label="实发金额">
               <b>￥{{ money(realAmount) }}</b>
            </el-form-item>
         </el-form>
         <el-alert v-if="realAmount <= 0" type="error" :closable="false"
            title="实发金额必须大于 0，请调整手续费或代扣税。" />
         <template #footer>
            <el-button type="primary" :loading="approveLoading" :disabled="realAmount <= 0" @click="submitApprove">
               确认通过
            </el-button>
            <el-button @click="approveOpen = false">取 消</el-button>
         </template>
      </el-dialog>
   </div>
</template>

<script setup name="WtDistWithdraw">
import {
   listWithdraw, getWithdraw, approveWithdraw, rejectWithdraw,
   startPayingWithdraw, markWithdrawPaid, markWithdrawFailed, revokeWithdrawPaid,
   getDistSummary, getDistReadiness
} from "@/api/warrior/promo"

const { proxy } = getCurrentInstance()
const { wt_dist_wd_status } = proxy.useDict("wt_dist_wd_status")

const list = ref([])
const summary = ref({})
const liability = ref(0)
const dualApproval = ref(true)
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const dateRange = ref([])

const detailOpen = ref(false)
const detail = ref(null)

const approveOpen = ref(false)
const approveLoading = ref(false)
const approveForm = ref({ withdrawId: null, amount: 0, feeAmount: "0", taxAmount: "0" })

const realAmount = computed(() =>
   Number(approveForm.value.amount || 0)
   - Number(approveForm.value.feeAmount || 0)
   - Number(approveForm.value.taxAmount || 0)
)

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      withdrawNo: null,
      distributorNo: null,
      payVoucher: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function money(value) {
   return Number(value || 0).toFixed(2)
}

function rowClass({ row }) {
   return row.status === "0" ? "row-pending" : (row.status === "5" ? "row-alert" : "")
}

function getList() {
   loading.value = true
   listWithdraw(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      list.value = response.rows
      total.value = response.total
   }).catch(() => { }).finally(() => { loading.value = false })
   getDistSummary({
      beginTime: dateRange.value && dateRange.value[0],
      endTime: dateRange.value && dateRange.value[1]
   }).then(res => {
      summary.value = (res.data && res.data.withdraw) || {}
      liability.value = (res.data && res.data.account && res.data.account.liabilityAmount) || 0
   }).catch(() => { })
   getDistReadiness().then(res => {
      dualApproval.value = res.data ? res.data.dualApproval !== false : true
   }).catch(() => { })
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

function showPendingOnly() {
   queryParams.value.status = "0"
   handleQuery()
}

function openDetail(row) {
   getWithdraw(row.withdrawId).then(res => {
      detail.value = res.data || null
      detailOpen.value = true
   })
}

function handleApprove(row) {
   approveForm.value = {
      withdrawId: row.withdrawId,
      amount: row.amount,
      feeAmount: "0",
      taxAmount: "0"
   }
   approveOpen.value = true
}

function submitApprove() {
   approveLoading.value = true
   approveWithdraw(approveForm.value.withdrawId, {
      feeAmount: approveForm.value.feeAmount || 0,
      taxAmount: approveForm.value.taxAmount || 0
   }).then(() => {
      approveOpen.value = false
      proxy.$modal.msgSuccess("已通过，等待财务打款")
      getList()
   }).catch(() => { }).finally(() => { approveLoading.value = false })
}

function handleReject(row) {
   proxy.$prompt("驳回后冻结的金额会退回可提现余额。请填写原因，申请人会在小程序里看到", "驳回提现")
      .then(({ value }) => rejectWithdraw(row.withdrawId, { reason: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已驳回") })
      .catch(() => { })
}

/** 领单：抢到这一步的人才是去银行转账的人，避免两个财务同时打款 */
function handleStartPaying(row) {
   proxy.$modal.confirm("领单后这笔提现归你处理，其他人无法再操作。确认吗？")
      .then(() => startPayingWithdraw(row.withdrawId))
      .then(() => { getList(); proxy.$modal.msgSuccess("已领单，请去银行完成转账后回来登记凭证") })
      .catch(() => { })
}

function handlePaid(row) {
   proxy.$prompt("请填写银行转账流水号（不少于 4 位）。凭证号全局唯一，同一笔转账不能登记两次。",
      "登记打款凭证", { inputPlaceholder: "如 20260903123456789" })
      .then(({ value }) => markWithdrawPaid(row.withdrawId, { payVoucher: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已登记打款") })
      .catch(() => { })
}

function handleFailed(row) {
   proxy.$prompt("登记失败后冻结的金额会退回可提现余额。请填写原因", "打款失败")
      .then(({ value }) => markWithdrawFailed(row.withdrawId, { reason: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已登记") })
      .catch(() => { })
}

/** 银行退票、凭证填错时的出口。钱退回可提现，原凭证号留在失败原因里方便对账 */
function handleRevoke(row) {
   proxy.$prompt(
      "撤销后这笔钱会退回推广人的可提现余额，原凭证号会记在失败原因里。请填写撤销原因。",
      "撤销打款", { inputPlaceholder: "如：银行退票 / 凭证号填错" })
      .then(({ value }) => revokeWithdrawPaid(row.withdrawId, { reason: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已撤销，金额已退回可提现") })
      .catch(() => { })
}

function handleExport() {
   proxy.$modal.confirm(
      "导出的清单里包含解密后的收款户名和账号，用于线下打款。这次导出会记入操作日志，请勿转发。"
   ).then(() => {
      proxy.download("warrior/dist/withdraw/export",
         { ...queryParams.value }, `推广提现_${new Date().getTime()}.xlsx`)
   }).catch(() => { })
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

.summary-card.alert {
   border-color: #e6a23c;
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

.summary-hint {
   font-size: 12px;
   color: #c0c4cc;
}

.muted {
   color: #909399;
}

.ml4 {
   margin-left: 4px;
}

.small {
   font-size: 12px;
}

.mb8 {
   margin-bottom: 8px;
}

:deep(.row-pending) {
   background: #fdf6ec;
}

:deep(.row-alert) {
   background: #fef0f0;
}
</style>
