<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="手机号" prop="mobile">
            <el-input v-model="queryParams.mobile" placeholder="请输入手机号" clearable style="width: 170px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="昵称" prop="nickname">
            <el-input v-model="queryParams.nickname" placeholder="请输入昵称" clearable style="width: 150px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="姓名" prop="realName">
            <el-input v-model="queryParams.realName" placeholder="请输入真实姓名" clearable style="width: 150px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 130px">
               <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="注册时间">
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
            <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['warrior:member:add']">新增</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['warrior:member:edit']">修改</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['warrior:member:remove']">删除</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:member:export']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="memberList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="ID" align="center" prop="memberId" width="80" />
         <el-table-column label="昵称" align="center" prop="nickname" min-width="140" :show-overflow-tooltip="true" />
         <el-table-column label="手机号" align="center" prop="mobile" width="140">
            <template #default="scope"><span>{{ scope.row.mobile || '未绑定' }}</span></template>
         </el-table-column>
         <el-table-column label="真实姓名" align="center" prop="realName" width="110" />
         <el-table-column label="性别" align="center" prop="gender" width="80">
            <template #default="scope">
               <dict-tag :options="sys_user_sex" :value="scope.row.gender" />
            </template>
         </el-table-column>
         <el-table-column label="积分" align="center" prop="points" width="90" />
         <el-table-column label="状态" align="center" prop="status" width="100">
            <template #default="scope">
               <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="最后登录" align="center" prop="lastLoginTime" width="160">
            <template #default="scope">
               <span>{{ parseTime(scope.row.lastLoginTime) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="注册时间" align="center" prop="createTime" width="160">
            <template #default="scope">
               <span>{{ parseTime(scope.row.createTime) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="330" fixed="right" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="warning" icon="Coin" @click="openPoints(scope.row)" v-hasPermi="['warrior:points:adjust']">积分</el-button>
               <el-button link type="primary" @click="checkInStaffRef.open(scope.row)" v-hasPermi="['warrior:checkin:grant']">核销权限</el-button>
               <el-button link type="success" icon="Present" @click="openBenefit(scope.row)" v-hasPermi="['warrior:benefit:grant']">权益</el-button>
               <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['warrior:member:edit']">修改</el-button>
               <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:member:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <!-- 会员表单 -->
      <el-dialog :title="title" v-model="open" width="740px" append-to-body>
         <el-form ref="memberRef" :model="form" :rules="rules" label-width="110px">
            <el-row :gutter="20">
               <el-col :span="12">
                  <el-form-item label="手机号" prop="mobile" :required="form.memberId == null">
                     <el-input v-model="form.mobile" placeholder="请输入手机号" :disabled="form.memberId != null" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="昵称" prop="nickname">
                     <el-input v-model="form.nickname" placeholder="请输入昵称" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="真实姓名" prop="realName">
                     <el-input v-model="form.realName" placeholder="请输入真实姓名" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="性别" prop="gender">
                     <el-select v-model="form.gender" placeholder="请选择性别" style="width: 100%">
                        <el-option v-for="dict in sys_user_sex" :key="dict.value" :label="dict.label" :value="dict.value" />
                     </el-select>
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="证件号" prop="idCard">
                     <el-input v-model="form.idCard" placeholder="请输入证件号" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="出生日期" prop="birthday">
                     <el-date-picker v-model="form.birthday" type="date" value-format="YYYY-MM-DD" placeholder="请选择出生日期" style="width: 100%" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="紧急联系人" prop="emergencyName">
                     <el-input v-model="form.emergencyName" placeholder="请输入紧急联系人" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="紧急电话" prop="emergencyMobile">
                     <el-input v-model="form.emergencyMobile" placeholder="请输入紧急联系人电话" />
                  </el-form-item>
               </el-col>
               <el-col :span="12">
                  <el-form-item label="状态" prop="status">
                     <el-radio-group v-model="form.status">
                        <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
                     </el-radio-group>
                  </el-form-item>
               </el-col>
               <el-col :span="24">
                  <el-form-item label="备注" prop="remark">
                     <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" />
                  </el-form-item>
               </el-col>
            </el-row>
            <el-form-item label="成长值"><el-input-number v-model="form.growthValue" :min="0" :precision="0" /></el-form-item>
            <el-form-item label="勇士等级"><el-input-number v-model="form.levelNo" :min="1" :max="6" :precision="0" /></el-form-item>
            <el-form-item label="等级名称"><el-input v-model="form.levelName" maxlength="30" /></el-form-item>
            <el-form-item label="升级成长值"><el-input-number v-model="form.nextGrowth" :min="1" :precision="0" /></el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitForm">确 定</el-button>
               <el-button @click="cancel">取 消</el-button>
            </div>
         </template>
      </el-dialog>

      <!-- 积分调整 -->
      <el-dialog title="积分调整" v-model="pointsOpen" width="480px" append-to-body>
         <el-form ref="pointsRef" :model="pointsForm" :rules="pointsRules" label-width="100px">
            <el-form-item label="会员">
               <span>{{ current.nickname }}（{{ current.mobile || '未绑定手机号' }}）当前 {{ current.points || 0 }} 分</span>
            </el-form-item>
            <el-form-item label="积分变动" prop="points">
               <el-input-number v-model="pointsForm.points" :step="10" :precision="0" controls-position="right" style="width: 100%" />
               <div class="el-form-item__description">正数为增加，负数为扣减</div>
            </el-form-item>
            <el-form-item label="说明" prop="title">
               <el-input v-model="pointsForm.title" placeholder="如：活动奖励 / 违规扣减" />
            </el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitPoints">确 定</el-button>
               <el-button @click="pointsOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>

      <!-- 权益发放 -->
      <el-dialog title="权益发放" v-model="benefitOpen" width="560px" append-to-body>
         <el-form label-width="100px">
            <el-form-item label="会员">
               <span>{{ current.nickname }}（{{ current.mobile || '未绑定手机号' }}）</span>
            </el-form-item>
            <el-form-item label="已有权益">
               <el-tag v-for="item in ownedBenefits" :key="item.id" class="mr8" type="success">{{ item.benefitName }}</el-tag>
               <span v-if="!ownedBenefits.length">暂无</span>
            </el-form-item>
            <el-form-item label="发放权益">
               <el-select v-model="benefitIds" multiple placeholder="请选择要发放的权益" style="width: 100%">
                  <el-option v-for="item in benefitOptions" :key="item.value" :label="item.label" :value="item.value" />
               </el-select>
            </el-form-item>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitBenefit">确 定</el-button>
               <el-button @click="benefitOpen = false">取 消</el-button>
            </div>
         </template>
      </el-dialog>
      <CheckInStaffDialog ref="checkInStaffRef" />
   </div>
</template>

<script setup name="WtMember">
import CheckInStaffDialog from '@/components/CheckInStaffDialog/index.vue'
const checkInStaffRef=ref(null)
import { listWtMember, getWtMember, addWtMember, updateWtMember, delWtMember } from "@/api/warrior/member"
import { allWtBenefit } from "@/api/warrior/benefit"
import { adjustPoints, grantBenefit, getMemberBenefits } from "@/api/warrior/ops"

const { proxy } = getCurrentInstance()
const { sys_normal_disable, sys_user_sex } = proxy.useDict("sys_normal_disable", "sys_user_sex")

const memberList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")
const dateRange = ref([])
const current = ref({})

function validateMobile(rule, value, callback) {
   if (form.value.memberId == null && !value) {
      callback(new Error("手机号不能为空"))
      return
   }
   if (value && !/^1\d{10}$/.test(value)) {
      callback(new Error("请输入正确的手机号"))
      return
   }
   callback()
}

const data = reactive({
   form: {},
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      mobile: null,
      nickname: null,
      realName: null,
      status: null
   },
   rules: {
       mobile: [{ validator: validateMobile, trigger: "blur" }],
      nickname: [{ required: true, message: "昵称不能为空", trigger: "blur" }]
   }
})
const { queryParams, form, rules } = toRefs(data)

function getList() {
   loading.value = true
   listWtMember(proxy.addDateRange(queryParams.value, dateRange.value)).then(response => {
      memberList.value = response.rows
      total.value = response.total
   }).catch(() => {}).finally(() => { loading.value = false })
}

function cancel() {
   open.value = false
   reset()
}

function reset() {
   form.value = {
      growthValue: 0, levelNo: 1, levelName: '见习勇士', nextGrowth: 320, memberId: null, mobile: "", nickname: "", realName: "", gender: "0", idCard: "",
      birthday: null, emergencyName: "", emergencyMobile: "", status: "0", remark: ""
   }
   proxy.resetForm("memberRef")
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
   ids.value = selection.map(item => item.memberId)
   single.value = selection.length != 1
   multiple.value = !selection.length
}

function handleAdd() {
   reset()
   open.value = true
   title.value = "新增会员"
}

function handleUpdate(row) {
   reset()
   const memberId = row.memberId || ids.value[0]
   getWtMember(memberId).then(response => {
      form.value = response.data
      open.value = true
      title.value = "修改会员"
   })
}

function submitForm() {
   proxy.$refs["memberRef"].validate(valid => {
      if (!valid) return
      const action = form.value.memberId != null ? updateWtMember : addWtMember
      action(form.value).then(() => {
         proxy.$modal.msgSuccess(form.value.memberId != null ? "修改成功" : "新增成功")
         open.value = false
         getList()
      })
   })
}

function handleDelete(row) {
   const memberIds = row.memberId || ids.value
   proxy.$modal.confirm('确认删除选中的会员吗？删除后该账号无法登录小程序。').then(function () {
      return delWtMember(memberIds)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

function handleExport() {
   proxy.download('warrior/member/export', {
      ...proxy.addDateRange(queryParams.value, dateRange.value)
   }, `member_${new Date().getTime()}.xlsx`)
}

/* ---------------------------- 积分 ---------------------------- */

const pointsOpen = ref(false)
const pointsForm = ref({})
const pointsRules = {
   points: [{ required: true, message: "积分变动不能为空", trigger: "blur" }]
}

function openPoints(row) {
   current.value = row
   pointsForm.value = { memberId: row.memberId, points: 10, title: "" }
   pointsOpen.value = true
}

function submitPoints() {
   proxy.$refs["pointsRef"].validate(valid => {
      if (!valid) return
      if (!pointsForm.value.points) {
         proxy.$modal.msgWarning("积分变动不能为 0")
         return
      }
      adjustPoints(pointsForm.value).then(() => {
         proxy.$modal.msgSuccess("调整成功")
         pointsOpen.value = false
         getList()
      }).catch(() => {})
   })
}

/* ---------------------------- 权益 ---------------------------- */

const benefitOpen = ref(false)
const benefitIds = ref([])
const benefitOptions = ref([])
const ownedBenefits = ref([])

function loadBenefits() {
   allWtBenefit({ status: "0" }).then(res => {
      benefitOptions.value = (res.data || []).map(item => ({ value: item.benefitId, label: item.benefitName }))
   })
}

function openBenefit(row) {
   current.value = row
   benefitIds.value = []
   ownedBenefits.value = []
   getMemberBenefits(row.memberId).then(res => {
      ownedBenefits.value = res.data || []
   })
   benefitOpen.value = true
}

function submitBenefit() {
   if (!benefitIds.value.length) {
      proxy.$modal.msgWarning("请选择要发放的权益")
      return
   }
   grantBenefit({ memberId: current.value.memberId, benefitIds: benefitIds.value }).then(res => {
      proxy.$modal.msgSuccess(res.msg || "发放成功")
      benefitOpen.value = false
   })
}

loadBenefits()
getList()
</script>

<style scoped>
.mr8 {
   margin-right: 8px;
}

.el-form-item__description {
   margin-top: 4px;
   color: #909399;
   font-size: 12px;
   line-height: 18px;
}
</style>
