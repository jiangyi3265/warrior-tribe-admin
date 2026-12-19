<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="订单编号" prop="orderNo">
            <el-input v-model="queryParams.orderNo" placeholder="请输入订单编号" clearable style="width: 200px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="收货人" prop="consignee">
            <el-input v-model="queryParams.consignee" placeholder="请输入收货人" clearable style="width: 140px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="手机号" prop="mobile">
            <el-input v-model="queryParams.mobile" placeholder="请输入手机号" clearable style="width: 160px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 130px">
               <el-option v-for="dict in wt_order_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="下单时间">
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
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:order:export']">导出</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="info" plain icon="DeleteFilled" @click="openRecycle" v-hasPermi="['warrior:order:list']">回收站</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="orderList" @expand-change="handleExpand" row-key="orderId">
         <el-table-column type="expand">
            <template #default="scope">
               <el-table :data="itemsMap[scope.row.orderId] || []" size="small" style="width: 90%; margin-left: 5%">
                  <el-table-column label="商品" align="center" prop="productName" min-width="200" />
                  <el-table-column label="规格" align="center" prop="skuName" min-width="160" />
                  <el-table-column label="单价" align="center" prop="price" width="120">
                     <template #default="s">￥{{ Number(s.row.price || 0).toFixed(2) }}</template>
                  </el-table-column>
                  <el-table-column label="数量" align="center" prop="quantity" width="90" />
                  <el-table-column label="小计" align="center" prop="amount" width="120">
                     <template #default="s">￥{{ Number(s.row.amount || 0).toFixed(2) }}</template>
                  </el-table-column>
               </el-table>
            </template>
         </el-table-column>
         <el-table-column label="订单编号" align="center" prop="orderNo" width="180" />
         <el-table-column label="会员" align="center" prop="memberNickname" width="120" :show-overflow-tooltip="true" />
         <el-table-column label="收货人" align="center" prop="consignee" width="100" />
         <el-table-column label="手机号" align="center" prop="mobile" width="130" />
         <el-table-column label="收货地址" align="center" prop="address" min-width="200" :show-overflow-tooltip="true" />
         <el-table-column label="件数" align="center" prop="totalQuantity" width="70" />
         <el-table-column label="运费" width="90" align="center"><template #default="{row}">￥{{ Number(row.shippingAmount||0).toFixed(2) }}</template></el-table-column><el-table-column label="优惠抵扣" align="center" width="160"><template #default="{row}"><span v-if="Number(row.discountAmount)>0">￥{{ Number(row.discountAmount).toFixed(2) }}<br /><small>{{ row.discountCode }}</small></span><span v-else>—</span></template></el-table-column>
         <el-table-column label="金额" align="center" prop="totalAmount" width="110">
            <template #default="scope">
               <span>￥{{ Number(scope.row.totalAmount || 0).toFixed(2) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="状态" align="center" prop="status" width="100">
            <template #default="scope">
               <dict-tag :options="wt_order_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="快递" align="center" width="180" :show-overflow-tooltip="true">
            <template #default="scope">
               <span v-if="scope.row.expressNo">{{ scope.row.expressCompany }} {{ scope.row.expressNo }}</span>
               <span v-else>-</span>
            </template>
         </el-table-column>
         <el-table-column label="下单时间" align="center" prop="createTime" width="160">
            <template #default="scope">
               <span>{{ parseTime(scope.row.createTime) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="200" fixed="right" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="primary" icon="Van" v-if="scope.row.status === '1'"
                  @click="openShip(scope.row)" v-hasPermi="['warrior:order:ship']">发货</el-button>
               <el-button link type="success" icon="Select" v-if="scope.row.status === '2'"
                  @click="handleFinish(scope.row)" v-hasPermi="['warrior:order:edit']">完成</el-button>
               <el-button link type="warning" icon="CircleClose" v-if="scope.row.status === '0' || scope.row.status === '1'"
                  @click="handleCancel(scope.row)" v-hasPermi="['warrior:order:edit']">取消</el-button>
               <el-button link type="warning" icon="Back" v-if="scope.row.status === '2'"
                  @click="handleRevertShip(scope.row)" v-hasPermi="['warrior:order:ship']">撤回发货</el-button>
               <el-button link type="primary" icon="Edit" v-if="scope.row.status === '2' || scope.row.status === '3'"
                  @click="openExpress(scope.row)" v-hasPermi="['warrior:order:ship']">改快递</el-button>
               <el-button link type="danger" icon="RefreshLeft" v-if="['1','2','3','5'].includes(scope.row.status)"
                  @click="openRefund(scope.row)" v-hasPermi="['warrior:order:refund']">退款</el-button>
               <el-button link type="danger" icon="Delete" v-if="scope.row.status === '4' || scope.row.status === '6'"
                  @click="handleDelete(scope.row)" v-hasPermi="['warrior:order:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog title="订单发货" v-model="shipOpen" width="520px" append-to-body>
         <el-alert type="info" :closable="false" show-icon class="mb8"
            title="发货后小程序「我的订单」立即显示快递公司与单号。" />
         <el-form ref="shipRef" :model="shipForm" :rules="shipRules" label-width="100px">
            <el-form-item label="订单编号">
               <el-input v-model="shipForm.orderNo" disabled />
            </el-form-item>
            <el-form-item label="快递公司" prop="expressCompany">
               <el-input v-model="shipForm.expressCompany" placeholder="如：顺丰速运" />
            </el-form-item>
            <el-form-item label="快递单号" prop="expressNo">
               <el-input v-model="shipForm.expressNo" placeholder="请输入快递单号" />
            </el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitShip">确认发货</el-button>
               <el-button @click="shipOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>

      <!-- 退款：金额必须显式确认，支持部分退款 -->
      <el-dialog title="发起退款" v-model="refundOpen" width="480px" append-to-body>
         <el-form ref="refundRef" :model="refundForm" :rules="refundRules" label-width="96px">
            <el-form-item label="订单编号"><span>{{ refundForm.orderNo }}</span></el-form-item>
            <el-form-item label="订单状态">
               <dict-tag :options="wt_order_status" :value="refundForm.status" />
            </el-form-item>
            <el-form-item label="实付金额">
               <span class="refund-total">￥{{ Number(refundForm.totalAmount || 0).toFixed(2) }}</span>
            </el-form-item>
            <el-form-item label="退款金额" prop="refundAmount">
               <el-input-number v-model="refundForm.refundAmount" :min="0.01"
                  :max="Number(refundForm.totalAmount || 0)" :precision="2" :step="1"
                  controls-position="right" style="width: 100%" />
               <div class="form-tip">默认全额退。部分退款只退差价，不回补库存、不取消订单。</div>
            </el-form-item>
            <el-form-item label="退款原因" prop="reason">
               <el-input v-model="refundForm.reason" type="textarea" :rows="2" maxlength="80" show-word-limit
                  placeholder="会同步给微信，用户在账单里能看到" />
            </el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="danger" :loading="refundLoading" @click="submitRefund">确认退款</el-button>
               <el-button @click="refundOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>

      <!-- 改快递：单号填错时不动订单状态，只改快递信息 -->
      <el-dialog title="修改快递信息" v-model="expressOpen" width="420px" append-to-body>
         <el-form ref="expressRef" :model="expressForm" :rules="expressRules" label-width="90px">
            <el-form-item label="订单编号"><span>{{ expressForm.orderNo }}</span></el-form-item>
            <el-form-item label="快递公司">
               <el-input v-model="expressForm.expressCompany" maxlength="64" />
            </el-form-item>
            <el-form-item label="快递单号" prop="expressNo">
               <el-input v-model="expressForm.expressNo" maxlength="64" />
            </el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitExpress">确 定</el-button>
               <el-button @click="expressOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>

      <!-- 回收站：误删的订单可以恢复 -->
      <el-dialog title="订单回收站" v-model="recycleOpen" width="820px" append-to-body>
         <el-table v-loading="recycleLoading" :data="recycleList" height="380">
            <el-table-column label="订单编号" prop="orderNo" width="200" />
            <el-table-column label="收货人" prop="consignee" width="110" />
            <el-table-column label="金额" width="110">
               <template #default="scope">￥{{ Number(scope.row.totalAmount || 0).toFixed(2) }}</template>
            </el-table-column>
            <el-table-column label="状态" width="100">
               <template #default="scope"><dict-tag :options="wt_order_status" :value="scope.row.status" /></template>
            </el-table-column>
            <el-table-column label="删除时间" prop="updateTime" width="170" />
            <el-table-column label="操作" width="100" fixed="right">
               <template #default="scope">
                  <el-button link type="primary" @click="handleRestore(scope.row)"
                     v-hasPermi="['warrior:order:remove']">恢复</el-button>
               </template>
            </el-table-column>
         </el-table>
         <pagination v-show="recycleTotal > 0" :total="recycleTotal" v-model:page="recycleQuery.pageNum"
            v-model:limit="recycleQuery.pageSize" @pagination="loadRecycle" />
      </el-dialog>
   </div>
</template>

<script setup name="WtOrder">
import { listWtOrder, delWtOrder } from "@/api/warrior/order"
import { shipOrder, finishOrder, cancelOrder, getOrderItems, requestRefund, listDeletedOrders, restoreOrder, revertShipment, updateExpress } from "@/api/warrior/ops"

const { proxy } = getCurrentInstance()
const { wt_order_status } = proxy.useDict("wt_order_status")

const orderList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const dateRange = ref([])
const itemsMap = ref({})

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      orderNo: null,
      consignee: null,
      mobile: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function getList() {
   loading.value = true
   listWtOrder(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      orderList.value = response.rows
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

/** 展开时按需加载订单明细 */
function handleExpand(row, expanded) {
   if (!expanded.length || itemsMap.value[row.orderId]) return
   getOrderItems(row.orderId).then(res => {
      itemsMap.value = { ...itemsMap.value, [row.orderId]: res.data || [] }
   })
}

/* ---------------------------- 发货 ---------------------------- */

const shipOpen = ref(false)
const shipForm = ref({})
const shipRules = {
   expressNo: [{ required: true, message: "快递单号不能为空", trigger: "blur" }]
}

function openShip(row) {
   shipForm.value = { orderId: row.orderId, orderNo: row.orderNo, expressCompany: "顺丰速运", expressNo: "" }
   shipOpen.value = true
}

function submitShip() {
   proxy.$refs["shipRef"].validate(valid => {
      if (!valid) return
      shipOrder(shipForm.value).then(() => {
         proxy.$modal.msgSuccess("发货成功")
         shipOpen.value = false
         getList()
      })
   })
}

function handleFinish(row) {
   proxy.$modal.confirm(`确认将订单「${row.orderNo}」标记为已完成吗？`).then(function () {
      return finishOrder(row.orderId)
   }).then(() => {
      proxy.$modal.msgSuccess("操作成功")
      getList()
   }).catch(() => { })
}

function handleCancel(row) {
   // 已付款的订单点「取消」，后端做的其实是原路退款。
   // 以前不管哪种情况都说「库存会自动回补 / 订单已取消」，
   // 运营以为只是取消，实际已经把钱退给用户了。
   const paid = Number(row.totalAmount) > 0 && ["1", "2", "3"].includes(String(row.status))
   const tip = paid
      ? `订单「${row.orderNo}」已付款 ${row.totalAmount} 元，取消将向用户发起原路退款，退款成功后才回补库存。确认吗？`
      : `确认取消未付款订单「${row.orderNo}」吗？库存会立即回补。`
   proxy.$modal.confirm(tip).then(function () {
      return cancelOrder(row.orderId)
   }).then((res) => {
      // 用后端返回的实际结果，别自己编一句
      proxy.$modal.msgSuccess(res.msg || "已处理")
      getList()
   }).catch(() => { })
}

/* ---------------------------- 发错货的补救 ---------------------------- */

function handleRevertShip(row) {
   proxy.$modal.confirm(`将把订单「${row.orderNo}」退回「待发货」并清空快递信息，用于发错货后重新发。确认吗？`)
      .then(() => revertShipment(row.orderId))
      .then(() => { proxy.$modal.msgSuccess("已撤回发货"); getList() })
      .catch(() => { })
}

const expressOpen = ref(false)
const expressForm = ref({})
const expressRules = {
   expressNo: [{ required: true, message: "快递单号不能为空", trigger: "blur" }]
}

function openExpress(row) {
   expressForm.value = {
      orderId: row.orderId, orderNo: row.orderNo,
      expressCompany: row.expressCompany || "顺丰速运", expressNo: row.expressNo || ""
   }
   expressOpen.value = true
}

function submitExpress() {
   proxy.$refs["expressRef"].validate(valid => {
      if (!valid) return
      updateExpress(expressForm.value).then(() => {
         proxy.$modal.msgSuccess("快递信息已更新")
         expressOpen.value = false
         getList()
      })
   })
}

/* ---------------------------- 退款 ---------------------------- */

const refundOpen = ref(false)
const refundLoading = ref(false)
const refundForm = ref({})
const refundRules = {
   refundAmount: [{ required: true, message: "请填写退款金额", trigger: "blur" }],
   reason: [{ required: true, message: "请填写退款原因", trigger: "blur" }]
}

function openRefund(row) {
   refundForm.value = {
      businessId: row.orderId,
      orderNo: row.orderNo,
      status: row.status,
      totalAmount: row.totalAmount,
      refundAmount: Number(row.totalAmount || 0),
      reason: (row.status === "2" || row.status === "3") ? "用户退货退款" : "订单取消退款"
   }
   refundOpen.value = true
}

function submitRefund() {
   proxy.$refs["refundRef"].validate(valid => {
      if (!valid) return
      const paid = Number(refundForm.value.totalAmount || 0)
      const back = Number(refundForm.value.refundAmount || 0)
      const full = back >= paid
      const tip = full
         ? "将全额退款 " + paid.toFixed(2) + " 元，退款成功后库存自动回补。确认吗？"
         : "将部分退款 " + back.toFixed(2) + " 元（实付 " + paid.toFixed(2) + " 元）。部分退款不会回补库存或取消订单。确认吗？"
      proxy.$modal.confirm(tip).then(() => {
         refundLoading.value = true
         return requestRefund({
            businessType: "order",
            businessId: refundForm.value.businessId,
            reason: refundForm.value.reason,
            refundAmount: full ? null : back
         })
      }).then(() => {
         proxy.$modal.msgSuccess("退款申请已提交，最终以微信退款结果通知为准")
         refundOpen.value = false
         getList()
      }).catch(() => { }).finally(() => { refundLoading.value = false })
   })
}

/* ---------------------------- 回收站 ---------------------------- */

const recycleOpen = ref(false)
const recycleLoading = ref(false)
const recycleList = ref([])
const recycleTotal = ref(0)
const recycleQuery = ref({ pageNum: 1, pageSize: 10 })

function openRecycle() {
   recycleOpen.value = true
   recycleQuery.value.pageNum = 1
   loadRecycle()
}

function loadRecycle() {
   recycleLoading.value = true
   listDeletedOrders(recycleQuery.value).then(res => {
      recycleList.value = res.rows
      recycleTotal.value = res.total
   }).catch(() => { }).finally(() => { recycleLoading.value = false })
}

function handleRestore(row) {
   proxy.$modal.confirm("确认恢复订单「" + row.orderNo + "」吗？").then(function () {
      return restoreOrder(row.orderId)
   }).then(() => {
      proxy.$modal.msgSuccess("订单已恢复")
      loadRecycle()
      getList()
   }).catch(() => { })
}

function handleDelete(row) {
   proxy.$modal.confirm(`确认删除订单「${row.orderNo}」吗？删除后可在回收站恢复。`).then(function () {
      return delWtOrder(row.orderId)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

function handleExport() {
   proxy.download('warrior/order/export', {
      ...proxy.addDateRange(queryParams.value, dateRange.value)
   }, `order_${new Date().getTime()}.xlsx`)
}

getList()
</script>

<style scoped>
.refund-total { color: #f56c6c; font-size: 18px; font-weight: 600; }
.form-tip { margin-top: 4px; color: #909399; font-size: 12px; line-height: 18px; }
</style>
