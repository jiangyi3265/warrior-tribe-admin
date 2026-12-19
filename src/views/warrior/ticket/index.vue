<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="工单编号" prop="ticketNo">
            <el-input v-model="queryParams.ticketNo" placeholder="请输入工单编号" clearable style="width: 200px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="联系人" prop="name">
            <el-input v-model="queryParams.name" placeholder="请输入联系人" clearable style="width: 140px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="手机号" prop="mobile">
            <el-input v-model="queryParams.mobile" placeholder="请输入手机号" clearable style="width: 160px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="服务类型" prop="kind">
            <el-select v-model="queryParams.kind" placeholder="请选择类型" clearable style="width: 160px">
               <el-option v-for="dict in wt_ticket_kind" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 130px">
               <el-option v-for="dict in wt_ticket_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="提交时间">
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
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:ticket:export']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="ticketList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="工单编号" align="center" prop="ticketNo" width="180" />
         <el-table-column label="服务类型" align="center" prop="kind" width="130">
            <template #default="scope">
               <dict-tag :options="wt_ticket_kind" :value="scope.row.kind" />
            </template>
         </el-table-column>
         <el-table-column label="联系人" align="center" prop="name" width="100" />
         <el-table-column label="手机号" align="center" prop="mobile" width="130" />
         <el-table-column label="关联编号" align="center" prop="identifier" width="170" :show-overflow-tooltip="true" />
         <el-table-column label="需求说明" align="center" prop="note" min-width="220" :show-overflow-tooltip="true" />
         <el-table-column label="状态" align="center" prop="status" width="100">
            <template #default="scope">
               <dict-tag :options="wt_ticket_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="处理人" align="center" prop="handleBy" width="100" />
         <el-table-column label="提交时间" align="center" prop="createTime" width="160">
            <template #default="scope">
               <span>{{ parseTime(scope.row.createTime) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="150" fixed="right" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="primary" icon="ChatLineSquare" @click="openHandle(scope.row)" v-hasPermi="['warrior:ticket:handle']">处理</el-button>
               <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:ticket:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog title="处理服务工单" v-model="handleOpen" width="640px" append-to-body>
         <el-descriptions :column="2" border class="mb8">
            <el-descriptions-item label="工单编号">{{ current.ticketNo }}</el-descriptions-item>
            <el-descriptions-item label="服务类型">{{ current.kindName }}</el-descriptions-item>
            <el-descriptions-item label="联系人">{{ current.name }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ current.mobile }}</el-descriptions-item>
            <el-descriptions-item label="关联编号" :span="2">{{ current.identifier || '-' }}</el-descriptions-item>
            <el-descriptions-item label="需求说明" :span="2">{{ current.note }}</el-descriptions-item>
         </el-descriptions>
         <el-alert type="info" :closable="false" show-icon class="mb8"
            title="处理结果会显示在小程序对应的服务记录里。" />
         <el-form ref="handleRef" :model="handleForm" :rules="handleRules" label-width="90px">
            <el-form-item label="处理状态" prop="status">
               <el-select v-model="handleForm.status" placeholder="请选择状态" style="width: 100%">
                  <el-option v-for="dict in wt_ticket_status" :key="dict.value" :label="dict.label" :value="dict.value" />
               </el-select>
            </el-form-item>
            <el-form-item label="处理回复" prop="reply">
               <el-input v-model="handleForm.reply" type="textarea" :rows="4" placeholder="回复内容会同步给会员" />
            </el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitHandle">提 交</el-button>
               <el-button @click="handleOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>
   </div>
</template>

<script setup name="WtTicket">
import { listWtTicket, delWtTicket } from "@/api/warrior/ticket"
import { handleTicket } from "@/api/warrior/ops"

const { proxy } = getCurrentInstance()
const { wt_ticket_kind, wt_ticket_status } = proxy.useDict("wt_ticket_kind", "wt_ticket_status")

const ticketList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const total = ref(0)
const dateRange = ref([])

const data = reactive({
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      ticketNo: null,
      name: null,
      mobile: null,
      kind: null,
      status: null
   }
})
const { queryParams } = toRefs(data)

function getList() {
   loading.value = true
   listWtTicket(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      ticketList.value = response.rows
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
   ids.value = selection.map(item => item.ticketId)
}

const handleOpen = ref(false)
const current = ref({})
const handleForm = ref({})
const handleRules = {
   status: [{ required: true, message: "处理状态不能为空", trigger: "change" }]
}

function openHandle(row) {
   current.value = row
   handleForm.value = { ticketId: row.ticketId, status: row.status === "0" ? "1" : row.status, reply: row.reply || "" }
   handleOpen.value = true
}

function submitHandle() {
   proxy.$refs["handleRef"].validate(valid => {
      if (!valid) return
      handleTicket(handleForm.value).then(() => {
         proxy.$modal.msgSuccess("处理成功")
         handleOpen.value = false
         getList()
      })
   })
}

function handleDelete(row) {
   proxy.$modal.confirm(`确认删除工单「${row.ticketNo}」吗？`).then(function () {
      return delWtTicket(row.ticketId)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

function handleExport() {
   proxy.download('warrior/ticket/export', {
      ...proxy.addDateRange(queryParams.value, dateRange.value)
   }, `ticket_${new Date().getTime()}.xlsx`)
}

getList()
</script>
