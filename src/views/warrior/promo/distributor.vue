<template>
   <div class="app-container">
      <el-row :gutter="12" class="summary-row">
         <el-col :xs="12" :sm="6">
            <div class="summary-card" :class="{ alert: Number(summary.pendingCount) > 0 }">
               <div class="summary-label">待审核</div>
               <div class="summary-value warn">{{ summary.pendingCount || 0 }}</div>
               <div class="summary-hint">申请后需人工确认身份</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">已开通</div>
               <div class="summary-value ok">{{ summary.activeCount || 0 }}</div>
               <div class="summary-hint">本月新增 {{ summary.monthNew || 0 }}</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">已停用</div>
               <div class="summary-value">{{ summary.suspendedCount || 0 }}</div>
               <div class="summary-hint">保留奖励，不再计新单</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">已清退</div>
               <div class="summary-value danger">{{ summary.removedCount || 0 }}</div>
               <div class="summary-hint">未发放奖励已作废</div>
            </div>
         </el-col>
      </el-row>

      <el-alert v-if="!featureEnabled" type="warning" :closable="false" show-icon class="mb8"
         title="推广功能当前未开启">
         <template #default>
            后端 warrior.distribution.enabled 为 false，此时不会绑定归属、也不会产生奖励。
            已有数据不受影响。开启需要改配置并重启。
         </template>
      </el-alert>

      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="82px">
         <el-form-item label="微信昵称" prop="wxNickname">
            <el-input v-model="queryParams.wxNickname" placeholder="微信名或昵称" clearable style="width: 180px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="推广编号" prop="distributorNo">
            <el-input v-model="queryParams.distributorNo" placeholder="如 TG260903001" clearable style="width: 180px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="手机号" prop="memberMobile">
            <el-input v-model="queryParams.memberMobile" placeholder="完整手机号" clearable style="width: 160px"
               @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px">
               <el-option v-for="d in wt_dist_status" :key="d.value" :label="d.label" :value="d.value" />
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
            <el-button type="primary" plain icon="Plus" v-hasPermi="['warrior:dist:audit']" @click="openCreate">
               后台开通
            </el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" v-hasPermi="['warrior:dist:list']" @click="handleExport">
               导出
            </el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="list" :row-class-name="rowClass">
         <el-table-column label="推广编号" prop="distributorNo" width="130" />
         <el-table-column label="微信昵称" min-width="140">
            <template #default="scope">
               <div class="who">
                  <el-avatar v-if="scope.row.wxAvatar" :size="24" :src="scope.row.wxAvatar" />
                  <span>{{ scope.row.wxNickname || scope.row.memberNickname || '微信用户' }}</span>
               </div>
            </template>
         </el-table-column>
         <el-table-column label="手机号" prop="memberMobile" width="130">
            <template #default="scope">{{ maskMobile(scope.row.memberMobile) }}</template>
         </el-table-column>
         <el-table-column label="上级推广人" prop="parentName" width="130">
            <template #default="scope">{{ scope.row.parentName || '—' }}</template>
         </el-table-column>
         <!-- 层级在开通那一刻才写死，之前显示出来只会和「上级」列互相矛盾 -->
         <el-table-column label="层级" width="70" align="center">
            <template #default="scope">{{ scope.row.status === '0' ? '—' : scope.row.depth }}</template>
         </el-table-column>
         <el-table-column label="名下买家" prop="customerCount" width="90" align="center" />
         <el-table-column label="名下推广人" prop="subCount" width="100" align="center" />
         <el-table-column label="累计奖励" width="110" align="right">
            <template #default="scope">￥{{ money(scope.row.totalAmount) }}</template>
         </el-table-column>
         <el-table-column label="可提现" width="110" align="right">
            <template #default="scope">￥{{ money(scope.row.availableAmount) }}</template>
         </el-table-column>
         <el-table-column label="状态" width="140" align="center">
            <template #default="scope">
               <dict-tag :options="wt_dist_status" :value="scope.row.status" />
               <el-tag v-if="isFrozen(scope.row)" type="danger" size="small" class="ml4">风控冻结</el-tag>
            </template>
         </el-table-column>
         <el-table-column label="申请时间" prop="createTime" width="160" />
         <el-table-column label="操作" width="230" fixed="right">
            <template #default="scope">
               <el-button link type="primary" v-hasPermi="['warrior:dist:audit']" @click="openDetail(scope.row)">
                  详情
               </el-button>
               <template v-if="scope.row.status === '0'">
                  <el-button link type="success" v-hasPermi="['warrior:dist:audit']" @click="handleApprove(scope.row)">
                     开通
                  </el-button>
                  <el-button link type="danger" v-hasPermi="['warrior:dist:audit']" @click="handleReject(scope.row)">
                     驳回
                  </el-button>
               </template>
               <template v-else-if="scope.row.status === '1'">
                  <el-button link type="warning" v-hasPermi="['warrior:dist:audit']" @click="handleSuspend(scope.row)">
                     停用
                  </el-button>
                  <el-button v-if="isFrozen(scope.row)" link type="primary" v-hasPermi="['warrior:dist:audit']"
                     @click="handleUnfreeze(scope.row)">解冻</el-button>
                  <el-button v-else link type="danger" v-hasPermi="['warrior:dist:audit']"
                     @click="handleFreeze(scope.row)">冻结</el-button>
               </template>
               <!-- 已驳回：等申请人补齐资料重新提交，这里不需要动作，只显示原因 -->
               <span v-else-if="scope.row.status === '4'" class="muted small">
                  {{ scope.row.rejectReason || '已驳回' }}
               </span>
               <template v-else-if="scope.row.status === '2'">
                  <el-button link type="success" v-hasPermi="['warrior:dist:audit']" @click="handleResume(scope.row)">
                     恢复
                  </el-button>
                  <el-button link type="danger" v-hasPermi="['warrior:dist:remove']" @click="handleRemove(scope.row)">
                     清退
                  </el-button>
               </template>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <!-- 详情：解密后的收款信息 + 归属操作日志 -->
      <el-dialog title="推广人详情" v-model="detailOpen" width="720px" append-to-body>
         <el-descriptions :column="2" border v-if="detail.distributor">
            <el-descriptions-item label="推广编号">{{ detail.distributor.distributorNo }}</el-descriptions-item>
            <el-descriptions-item label="微信昵称">
               {{ detail.distributor.wxNickname || detail.distributor.memberNickname || '微信用户' }}
            </el-descriptions-item>
            <el-descriptions-item label="真实姓名">{{ detail.realName || '未填写' }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ maskMobile(detail.distributor.memberMobile) }}</el-descriptions-item>
            <el-descriptions-item label="收款户名">{{ detail.payeeName || '未填写' }}</el-descriptions-item>
            <el-descriptions-item label="收款账号">{{ detail.payeeAccount || '未填写' }}</el-descriptions-item>
            <el-descriptions-item label="开户行">{{ detail.distributor.payeeBank || '—' }}</el-descriptions-item>
            <el-descriptions-item label="申请说明">{{ detail.distributor.applyNote || '—' }}</el-descriptions-item>
            <el-descriptions-item label="关系路径">{{ detail.distributor.path }}</el-descriptions-item>
            <el-descriptions-item label="备注/原因">{{ detail.distributor.rejectReason || '—' }}</el-descriptions-item>
         </el-descriptions>

         <div class="section-title" v-if="detail.account">资金账户</div>
         <el-descriptions :column="4" border v-if="detail.account">
            <el-descriptions-item label="待结算">￥{{ money(detail.account.pendingAmount) }}</el-descriptions-item>
            <el-descriptions-item label="可提现">￥{{ money(detail.account.availableAmount) }}</el-descriptions-item>
            <el-descriptions-item label="提现冻结">￥{{ money(detail.account.frozenWithdraw) }}</el-descriptions-item>
            <el-descriptions-item label="风控冻结">￥{{ money(detail.account.frozenRisk) }}</el-descriptions-item>
            <el-descriptions-item label="累计已发放">￥{{ money(detail.account.withdrawnAmount) }}</el-descriptions-item>
            <el-descriptions-item label="待抵扣欠款">
               <span :class="{ danger: Number(detail.account.debtAmount) > 0 }">
                  ￥{{ money(detail.account.debtAmount) }}
               </span>
            </el-descriptions-item>
            <el-descriptions-item label="累计获得" :span="2">￥{{ money(detail.account.totalAmount) }}</el-descriptions-item>
         </el-descriptions>

         <div class="section-title">归属操作记录</div>
         <el-table :data="detail.logs || []" size="small" max-height="240">
            <el-table-column label="时间" prop="createTime" width="160" />
            <el-table-column label="动作" prop="action" width="90" />
            <el-table-column label="结果" prop="resultCode" width="140" />
            <el-table-column label="说明" prop="detail" show-overflow-tooltip />
            <el-table-column label="操作人" prop="operator" width="100" />
         </el-table>
      </el-dialog>

      <!-- 后台开通 -->
      <el-dialog title="后台开通推广人" v-model="createOpen" width="480px" append-to-body>
         <el-form :model="createForm" label-width="96px">
            <el-form-item label="会员ID">
               <el-input v-model="createForm.memberId" placeholder="在会员管理里复制" />
            </el-form-item>
            <el-form-item label="上级推广人">
               <el-input v-model="createForm.parentId" placeholder="留空则按「谁把他带进来的」自动确定" />
            </el-form-item>
            <el-form-item label="备注">
               <el-input v-model="createForm.note" type="textarea" :rows="2" placeholder="线下已谈好的合作方等" />
            </el-form-item>
         </el-form>
         <el-alert type="info" :closable="false" class="mt8"
            title="上级留空时会自动取这个会员当初是被谁的推广码带进来的。手工指定会覆盖它，请谨慎。" />
         <template #footer>
            <el-button type="primary" :loading="createLoading" @click="submitCreate">确 定</el-button>
            <el-button @click="createOpen = false">取 消</el-button>
         </template>
      </el-dialog>
   </div>
</template>

<script setup name="WtDistributor">
import {
   listDistributor, getDistributor, approveDistributor, rejectDistributor, suspendDistributor,
   resumeDistributor, removeDistributor, freezeDistributor, unfreezeDistributor,
   createDistributor, getDistSummary
} from "@/api/warrior/promo"

const { proxy } = getCurrentInstance()
const { wt_dist_status } = proxy.useDict("wt_dist_status")

const list = ref([])
const summary = ref({})
const featureEnabled = ref(true)
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const dateRange = ref([])

const detailOpen = ref(false)
const detail = ref({})
const createOpen = ref(false)
const createLoading = ref(false)
const createForm = ref({ memberId: "", parentId: "", note: "" })

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      wxNickname: null,
      distributorNo: null,
      memberMobile: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function money(value) {
   return Number(value || 0).toFixed(2)
}

/** 列表里的手机号只做展示，统一脱敏 */
function maskMobile(mobile) {
   if (!mobile || mobile.length < 11) return mobile || "—"
   return mobile.slice(0, 3) + "****" + mobile.slice(7)
}

function isFrozen(row) {
   return row.riskFreezeUntil && new Date(row.riskFreezeUntil.replace(/-/g, "/")) > new Date()
}

function rowClass({ row }) {
   return row.status === "0" ? "row-pending" : ""
}

function getList() {
   loading.value = true
   listDistributor(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      list.value = response.rows
      total.value = response.total
   }).catch(() => { }).finally(() => { loading.value = false })
   getDistSummary().then(res => {
      summary.value = (res.data && res.data.distributor) || {}
      featureEnabled.value = !!(res.data && res.data.enabled)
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
   getDistributor(row.distributorId).then(res => {
      detail.value = res.data || {}
      detailOpen.value = true
   })
}

/**
 * 开通。不在这里让运营挑上级——上级由「谁把他带进来的」决定，
 * 需要纠正时走详情里的改绑，那条路有原因字段和操作日志。
 */
function handleApprove(row) {
   proxy.$modal.confirm(
      "开通后，这个人的上级会按「当初是谁的推广码把他带进来的」自动确定并写死，之后不再变更。确认开通吗？"
   ).then(() => approveDistributor(row.distributorId, {}))
      .then(() => { getList(); proxy.$modal.msgSuccess("已开通") })
      .catch(() => { })
}

function handleReject(row) {
   proxy.$prompt("请填写驳回原因，申请人会在小程序里看到", "驳回申请", {
      inputPlaceholder: "如：收款信息与实名不符"
   }).then(({ value }) => rejectDistributor(row.distributorId, { reason: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已驳回") })
      .catch(() => { })
}

function handleSuspend(row) {
   proxy.$prompt("停用后不再绑定新买家、不再产生新奖励，已有奖励保留。请填写原因", "停用推广人")
      .then(({ value }) => suspendDistributor(row.distributorId, { reason: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已停用") })
      .catch(() => { })
}

function handleResume(row) {
   proxy.$modal.confirm("恢复后可以继续推广并产生奖励，确认吗？")
      .then(() => resumeDistributor(row.distributorId))
      .then(() => { getList(); proxy.$modal.msgSuccess("已恢复") })
      .catch(() => { })
}

function handleRemove(row) {
   proxy.$modal.confirm(
      "清退会作废这个人所有未发放的奖励，并解除名下全部买家归属，且不可撤销。确认吗？"
   ).then(() => proxy.$prompt("请填写清退原因", "清退推广人"))
      .then(({ value }) => removeDistributor(row.distributorId, { reason: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已清退") })
      .catch(() => { })
}

function handleFreeze(row) {
   proxy.$prompt("怀疑刷单时先冻结，冻结期内不绑新买家、可提现余额转入风控冻结。请填写原因", "风控冻结")
      .then(({ value }) => freezeDistributor(row.distributorId, { days: 7, reason: value }))
      .then(() => { getList(); proxy.$modal.msgSuccess("已冻结 7 天") })
      .catch(() => { })
}

function handleUnfreeze(row) {
   proxy.$modal.confirm("解冻后风控冻结的金额会回到可提现，确认吗？")
      .then(() => unfreezeDistributor(row.distributorId))
      .then(() => { getList(); proxy.$modal.msgSuccess("已解冻") })
      .catch(() => { })
}

function openCreate() {
   createForm.value = { memberId: "", parentId: "", note: "" }
   createOpen.value = true
}

function submitCreate() {
   if (!createForm.value.memberId) {
      proxy.$modal.msgError("请填写会员ID")
      return
   }
   createLoading.value = true
   createDistributor(createForm.value).then(res => {
      createOpen.value = false
      proxy.$modal.msgSuccess("已开通，推广编号 " + (res.msg || res.data || ""))
      getList()
   }).catch(() => { }).finally(() => { createLoading.value = false })
}

function handleExport() {
   proxy.download("warrior/dist/distributor/export",
      { ...queryParams.value }, `推广人_${new Date().getTime()}.xlsx`)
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
   border-color: #f56c6c;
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

.who {
   display: flex;
   align-items: center;
   gap: 6px;
}

.danger {
   color: #f56c6c;
   font-weight: 600;
}

.ml4 {
   margin-left: 4px;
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

.mt8 {
   margin-top: 8px;
}

:deep(.row-pending) {
   background: #fdf6ec;
}
</style>
