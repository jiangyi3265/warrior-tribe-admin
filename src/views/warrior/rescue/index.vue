<template>
   <div class="app-container">
      <el-alert type="info" :closable="false" show-icon class="mb8"
         title="这一页装的是「线上一定会发生、但以前只能找开发改库」的操作">
         <template #default>
            赛事延期给几百人退款、发错货撤回、用户投诉时查全链路、付了钱没报上手工补录——
            这四件事以前在后台都没有入口。每个操作都会写进操作日志，可追溯到人。
         </template>
      </el-alert>

      <el-tabs v-model="tab">
         <!-- ============ 客服全链路 ============ -->
         <el-tab-pane label="客服查全链路" name="timeline">
            <el-form :inline="true" @submit.prevent>
               <el-form-item label="手机号 / 昵称 / 会员ID">
                  <el-input v-model="keyword" placeholder="用户投诉时先在这里定位到人" clearable
                     style="width: 260px" @keyup.enter="doSearch" />
               </el-form-item>
               <el-form-item>
                  <el-button type="primary" icon="Search" :loading="loading" @click="doSearch">查询</el-button>
               </el-form-item>
            </el-form>

            <el-empty v-if="!timeline" description="输入手机号、昵称或会员ID 开始查询" />
            <template v-else>
               <el-descriptions :column="4" border class="mb8">
                  <el-descriptions-item label="会员ID">{{ timeline.member.memberId }}</el-descriptions-item>
                  <el-descriptions-item label="昵称">{{ timeline.member.nickname }}</el-descriptions-item>
                  <el-descriptions-item label="手机号">{{ timeline.member.mobile || '未绑定' }}</el-descriptions-item>
                  <el-descriptions-item label="状态">
                     <el-tag :type="timeline.member.status === '0' ? 'success' : 'danger'">
                        {{ timeline.member.status === '0' ? '正常' : '停用' }}
                     </el-tag>
                  </el-descriptions-item>
                  <el-descriptions-item label="真实姓名">{{ timeline.member.realName || '—' }}</el-descriptions-item>
                  <el-descriptions-item label="证件号">{{ timeline.member.idCard || '—' }}</el-descriptions-item>
                  <el-descriptions-item label="积分">{{ timeline.member.points || 0 }}</el-descriptions-item>
                  <el-descriptions-item label="注册时间">{{ timeline.member.createTime }}</el-descriptions-item>
               </el-descriptions>
               <div v-if="timeline.matched > 1" class="hint">
                  匹配到 {{ timeline.matched }} 个会员，当前展示最近注册的一个；用手机号查询可精确定位。
               </div>

               <el-collapse v-model="openPanels">
                  <el-collapse-item :title="`支付流水（${timeline.payments.length}）`" name="pay">
                     <el-table :data="timeline.payments" size="small">
                        <el-table-column label="商户单号" prop="outTradeNo" width="210" />
                        <el-table-column label="业务" prop="businessType" width="90" />
                        <el-table-column label="金额" width="100">
                           <template #default="s">￥{{ Number(s.row.amount || 0).toFixed(2) }}</template>
                        </el-table-column>
                        <el-table-column label="已退" width="100">
                           <template #default="s">{{ s.row.refundAmount ? '￥' + Number(s.row.refundAmount).toFixed(2) : '—' }}</template>
                        </el-table-column>
                        <el-table-column label="状态" width="100">
                           <template #default="s"><dict-tag :options="wt_payment_status" :value="s.row.status" /></template>
                        </el-table-column>
                        <el-table-column label="失败原因" prop="failReason" min-width="160" show-overflow-tooltip />
                        <el-table-column label="支付时间" prop="paidTime" width="165" />
                     </el-table>
                  </el-collapse-item>

                  <el-collapse-item :title="`商城订单（${timeline.orders.length}）`" name="order">
                     <el-table :data="timeline.orders" size="small">
                        <el-table-column label="订单编号" prop="orderNo" width="210" />
                        <el-table-column label="金额" width="100">
                           <template #default="s">￥{{ Number(s.row.amount || 0).toFixed(2) }}</template>
                        </el-table-column>
                        <el-table-column label="状态" width="100">
                           <template #default="s"><dict-tag :options="wt_order_status" :value="s.row.status" /></template>
                        </el-table-column>
                        <el-table-column label="快递" min-width="180">
                           <template #default="s">{{ s.row.expressNo ? s.row.expressCompany + ' ' + s.row.expressNo : '—' }}</template>
                        </el-table-column>
                        <el-table-column label="下单时间" prop="createTime" width="165" />
                        <el-table-column label="已删除" width="80">
                           <template #default="s">{{ s.row.delFlag === '2' ? '是' : '' }}</template>
                        </el-table-column>
                     </el-table>
                  </el-collapse-item>

                  <el-collapse-item :title="`赛事报名（${timeline.signups.length}）`" name="signup">
                     <el-table :data="timeline.signups" size="small">
                        <el-table-column label="报名编号" prop="signupNo" width="210" />
                        <el-table-column label="赛事" prop="title" min-width="180" show-overflow-tooltip />
                        <el-table-column label="组别" prop="groupName" width="120" />
                        <el-table-column label="金额" width="90">
                           <template #default="s">￥{{ Number(s.row.amount || 0).toFixed(2) }}</template>
                        </el-table-column>
                        <el-table-column label="支付" width="90">
                           <template #default="s"><dict-tag :options="wt_pay_status" :value="s.row.payStatus" /></template>
                        </el-table-column>
                        <el-table-column label="状态" width="90">
                           <template #default="s"><dict-tag :options="wt_signup_status" :value="s.row.status" /></template>
                        </el-table-column>
                        <el-table-column label="号码布" prop="bibNo" width="100" />
                        <el-table-column label="检录时间" prop="checkInTime" width="165" />
                     </el-table>
                  </el-collapse-item>

                  <el-collapse-item :title="`活动报名（${timeline.activitySignups.length}）`" name="act">
                     <el-table :data="timeline.activitySignups" size="small">
                        <el-table-column label="报名编号" prop="signupNo" width="210" />
                        <el-table-column label="活动" prop="title" min-width="200" show-overflow-tooltip />
                        <el-table-column label="状态" width="90">
                           <template #default="s"><dict-tag :options="wt_signup_status" :value="s.row.status" /></template>
                        </el-table-column>
                        <el-table-column label="核销时间" prop="checkInTime" width="165" />
                     </el-table>
                  </el-collapse-item>

                  <el-collapse-item :title="`服务工单（${timeline.tickets.length}）`" name="ticket">
                     <el-table :data="timeline.tickets" size="small">
                        <el-table-column label="工单编号" prop="ticketNo" width="200" />
                        <el-table-column label="类型" prop="kindName" width="120" />
                        <el-table-column label="诉求" prop="note" min-width="220" show-overflow-tooltip />
                        <el-table-column label="回复" prop="reply" min-width="200" show-overflow-tooltip />
                        <el-table-column label="提交时间" prop="createTime" width="165" />
                     </el-table>
                  </el-collapse-item>
               </el-collapse>
            </template>
         </el-tab-pane>

         <!-- ============ 赛事批量退款 ============ -->
         <el-tab-pane label="赛事批量退款" name="refund">
            <el-alert type="warning" :closable="false" show-icon class="mb8"
               title="赛事取消或延期时使用：给该赛事全部「已支付」的报名逐笔原路退款">
               <template #default>
                  逐笔退，单笔失败不影响其它笔，失败的会列出来。退款成功后名额自动释放。
                  单次最多 500 笔。这个动作不可撤销，请先确认赛事确实取消。
               </template>
            </el-alert>
            <el-form :inline="true" @submit.prevent>
               <el-form-item label="赛事">
                  <el-select v-model="refundMatchId" placeholder="选择要退款的赛事" filterable style="width: 320px">
                     <el-option v-for="m in matches" :key="m.matchId" :label="m.title" :value="m.matchId" />
                  </el-select>
               </el-form-item>
               <el-form-item label="退款原因">
                  <el-input v-model="refundReason" maxlength="80" show-word-limit
                     placeholder="会同步给微信，用户在账单里能看到" style="width: 300px" />
               </el-form-item>
               <el-form-item>
                  <el-button type="danger" :loading="refunding" @click="doBatchRefund"
                     v-hasPermi="['warrior:order:refund']">发起批量退款</el-button>
               </el-form-item>
            </el-form>
            <el-result v-if="refundResult" :icon="refundResult.failed ? 'warning' : 'success'"
               :title="`成功 ${refundResult.success} 笔，失败 ${refundResult.failed} 笔（共 ${refundResult.total} 笔）`">
               <template #extra>
                  <el-table v-if="refundResult.failures && refundResult.failures.length"
                     :data="refundResult.failures" size="small" style="max-width: 720px">
                     <el-table-column label="报名编号" prop="signupNo" width="210" />
                     <el-table-column label="姓名" prop="name" width="120" />
                     <el-table-column label="失败原因" prop="reason" min-width="260" />
                  </el-table>
               </template>
            </el-result>
         </el-tab-pane>

         <!-- ============ 手工补报名 ============ -->
         <el-tab-pane label="手工补报名" name="manual">
            <el-alert type="warning" :closable="false" show-icon class="mb8"
               title="用于「用户付了钱但业务没入账」的兜底：先试补单，补不回来再用这里">
               <template #default>
                  补录的报名默认按已结算处理，不会再向用户收费。名额照样走条件占用，不会超卖。
                  操作会记入日志，可追溯到人。
               </template>
            </el-alert>
            <el-form ref="manualRef" :model="manualForm" :rules="manualRules" label-width="110px" style="max-width: 560px">
               <el-form-item label="会员" prop="memberId">
                  <el-input v-model="manualForm.memberId" placeholder="会员ID（可在「客服查全链路」里查到）" />
               </el-form-item>
               <el-form-item label="赛事" prop="matchId">
                  <el-select v-model="manualForm.matchId" placeholder="选择赛事" filterable style="width: 100%"
                     @change="loadProjects">
                     <el-option v-for="m in matches" :key="m.matchId" :label="m.title" :value="m.matchId" />
                  </el-select>
               </el-form-item>
               <el-form-item label="组别">
                  <el-select v-model="manualForm.projectId" placeholder="不选则不占组别名额" clearable style="width: 100%">
                     <el-option v-for="p in projects" :key="p.projectId" :label="p.projectName" :value="p.projectId" />
                  </el-select>
               </el-form-item>
               <el-form-item label="参赛人姓名" prop="name">
                  <el-input v-model="manualForm.name" maxlength="20" />
               </el-form-item>
               <el-form-item label="参赛人手机" prop="mobile">
                  <el-input v-model="manualForm.mobile" maxlength="11" />
               </el-form-item>
               <el-form-item label="补录说明" prop="remark">
                  <el-input v-model="manualForm.remark" type="textarea" :rows="2" maxlength="200" show-word-limit
                     placeholder="写清为什么要补，例如：支付流水 ORDxxx 入账失败，已核对微信商户平台" />
               </el-form-item>
               <el-form-item>
                  <el-button type="primary" :loading="manualLoading" @click="doManualSignup"
                     v-hasPermi="['warrior:signup:add']">确认补录</el-button>
               </el-form-item>
            </el-form>
         </el-tab-pane>

         <!-- ============ 参赛照片 ============ -->
         <el-tab-pane label="参赛照片" name="photo">
            <el-alert type="info" :closable="false" show-icon class="mb8"
               title="照片按号码布归属：上传后，用户在小程序用报名编号查询就能看到自己的那几张" />
            <el-form :inline="true" @submit.prevent>
               <el-form-item label="赛事">
                  <el-select v-model="photoQuery.matchId" placeholder="全部" clearable filterable style="width: 260px"
                     @change="loadPhotos">
                     <el-option v-for="m in matches" :key="m.matchId" :label="m.title" :value="m.matchId" />
                  </el-select>
               </el-form-item>
               <el-form-item label="号码布">
                  <el-input v-model="photoQuery.bibNo" placeholder="按号码布筛选" clearable style="width: 160px"
                     @keyup.enter="loadPhotos" />
               </el-form-item>
               <el-form-item>
                  <el-button type="primary" icon="Search" @click="loadPhotos">查询</el-button>
                  <el-button type="success" icon="Upload" @click="photoOpen = true"
                     v-hasPermi="['warrior:signup:edit']">上传照片</el-button>
               </el-form-item>
            </el-form>
            <el-table v-loading="photoLoading" :data="photos">
               <el-table-column label="赛事" prop="matchTitle" min-width="200" show-overflow-tooltip />
               <el-table-column label="号码布" prop="bibNo" width="120" />
               <el-table-column label="预览" width="110">
                  <template #default="s">
                     <el-image :src="s.row.url" :preview-src-list="[s.row.url]" fit="cover"
                        style="width: 72px; height: 72px" preview-teleported />
                  </template>
               </el-table-column>
               <el-table-column label="地址" prop="url" min-width="260" show-overflow-tooltip />
               <el-table-column label="上传人" prop="createBy" width="110" />
               <el-table-column label="上传时间" prop="createTime" width="165" />
               <el-table-column label="操作" width="90" fixed="right">
                  <template #default="s">
                     <el-button link type="danger" @click="removePhoto(s.row)"
                        v-hasPermi="['warrior:signup:edit']">删除</el-button>
                  </template>
               </el-table-column>
            </el-table>
            <pagination v-show="photoTotal > 0" :total="photoTotal" v-model:page="photoQuery.pageNum"
               v-model:limit="photoQuery.pageSize" @pagination="loadPhotos" />

            <el-dialog title="上传参赛照片" v-model="photoOpen" width="560px" append-to-body>
               <el-form ref="photoRef" :model="photoForm" :rules="photoRules" label-width="90px">
                  <el-form-item label="赛事" prop="matchId">
                     <el-select v-model="photoForm.matchId" placeholder="选择赛事" filterable style="width: 100%">
                        <el-option v-for="m in matches" :key="m.matchId" :label="m.title" :value="m.matchId" />
                     </el-select>
                  </el-form-item>
                  <el-form-item label="号码布" prop="bibNo">
                     <el-input v-model="photoForm.bibNo" maxlength="32" placeholder="这批照片属于哪个号码布" />
                  </el-form-item>
                  <el-form-item label="照片">
                     <image-upload v-model="photoForm.urls" :limit="20" :fileSize="30" />
                     <div class="hint">一次最多 20 张，单张不超过 30MB。</div>
                  </el-form-item>
               </el-form>
               <template #footer>
                  <div class="dialog-footer">
                     <el-button type="primary" :loading="photoSaving" @click="submitPhotos">确 定</el-button>
                     <el-button @click="photoOpen = false">取 消</el-button>
                  </div>
               </template>
            </el-dialog>
         </el-tab-pane>
      </el-tabs>
   </div>
</template>

<script setup name="WarriorRescue">
import { memberTimeline, batchRefundMatch, manualSignup, listPhotos, addPhotos, delPhoto, getMatchProjects } from "@/api/warrior/ops"
import { listWtMatch } from "@/api/warrior/match"

const { proxy } = getCurrentInstance()
const { wt_order_status, wt_signup_status, wt_pay_status, wt_payment_status } =
   proxy.useDict("wt_order_status", "wt_signup_status", "wt_pay_status", "wt_payment_status")

const tab = ref("timeline")
const matches = ref([])

function loadMatches() {
   listWtMatch({ pageNum: 1, pageSize: 200 }).then(res => { matches.value = res.rows || [] })
}

/* ---------------------------- 客服全链路 ---------------------------- */

const keyword = ref("")
const loading = ref(false)
const timeline = ref(null)
const openPanels = ref(["pay", "order", "signup"])

function doSearch() {
   if (!keyword.value || keyword.value.trim().length < 2) {
      proxy.$modal.msgWarning("请输入手机号、昵称或会员ID")
      return
   }
   loading.value = true
   memberTimeline(keyword.value.trim())
      .then(res => { timeline.value = res.data })
      .catch(() => { timeline.value = null })
      .finally(() => { loading.value = false })
}

/* ---------------------------- 批量退款 ---------------------------- */

const refundMatchId = ref(null)
const refundReason = ref("赛事取消，全额退款")
const refunding = ref(false)
const refundResult = ref(null)

function doBatchRefund() {
   if (!refundMatchId.value) {
      proxy.$modal.msgWarning("请先选择赛事")
      return
   }
   const name = (matches.value.find(m => m.matchId === refundMatchId.value) || {}).title || ""
   proxy.$modal.confirm(`将给「${name}」全部已支付的报名逐笔原路退款，且不可撤销。确认吗？`).then(() => {
      refunding.value = true
      return batchRefundMatch({ matchId: refundMatchId.value, reason: refundReason.value })
   }).then(res => {
      refundResult.value = res.data
      proxy.$modal.msgSuccess(`已处理：成功 ${res.data.success} 笔，失败 ${res.data.failed} 笔`)
   }).catch(() => { }).finally(() => { refunding.value = false })
}

/* ---------------------------- 手工补报名 ---------------------------- */

const projects = ref([])
const manualLoading = ref(false)
const manualForm = ref({ memberId: "", matchId: null, projectId: null, name: "", mobile: "", remark: "" })
const manualRules = {
   memberId: [{ required: true, message: "请填写会员ID", trigger: "blur" }],
   matchId: [{ required: true, message: "请选择赛事", trigger: "change" }],
   name: [{ required: true, message: "请填写参赛人姓名", trigger: "blur" }],
   mobile: [{ required: true, pattern: /^1\d{10}$/, message: "请填写正确的手机号", trigger: "blur" }],
   remark: [{ required: true, message: "请写清补录原因，便于日后追溯", trigger: "blur" }]
}

function loadProjects(matchId) {
   manualForm.value.projectId = null
   if (!matchId) { projects.value = []; return }
   getMatchProjects(matchId).then(res => { projects.value = res.data || [] })
}

function doManualSignup() {
   proxy.$refs["manualRef"].validate(valid => {
      if (!valid) return
      proxy.$modal.confirm("补录的报名默认按已结算处理，不会再向用户收费。确认补录吗？").then(() => {
         manualLoading.value = true
         return manualSignup(manualForm.value)
      }).then(res => {
         proxy.$modal.msgSuccess("补录成功，报名编号 " + (res.data && res.data.id))
         manualForm.value = { memberId: "", matchId: null, projectId: null, name: "", mobile: "", remark: "" }
      }).catch(() => { }).finally(() => { manualLoading.value = false })
   })
}

/* ---------------------------- 参赛照片 ---------------------------- */

const photos = ref([])
const photoTotal = ref(0)
const photoLoading = ref(false)
const photoOpen = ref(false)
const photoSaving = ref(false)
const photoQuery = ref({ pageNum: 1, pageSize: 10, matchId: null, bibNo: "" })
const photoForm = ref({ matchId: null, bibNo: "", urls: "" })
const photoRules = {
   matchId: [{ required: true, message: "请选择赛事", trigger: "change" }],
   bibNo: [{ required: true, message: "请填写号码布", trigger: "blur" }]
}

function loadPhotos() {
   photoLoading.value = true
   listPhotos(photoQuery.value).then(res => {
      photos.value = res.rows || []
      photoTotal.value = res.total || 0
   }).catch(() => { }).finally(() => { photoLoading.value = false })
}

function submitPhotos() {
   proxy.$refs["photoRef"].validate(valid => {
      if (!valid) return
      const urls = String(photoForm.value.urls || "").split(",").filter(Boolean)
      if (!urls.length) { proxy.$modal.msgWarning("请先上传照片"); return }
      photoSaving.value = true
      addPhotos({ matchId: photoForm.value.matchId, bibNo: photoForm.value.bibNo.trim(), urls })
         .then(res => {
            proxy.$modal.msgSuccess(res.msg)
            photoOpen.value = false
            photoForm.value = { matchId: null, bibNo: "", urls: "" }
            loadPhotos()
         }).catch(() => { }).finally(() => { photoSaving.value = false })
   })
}

function removePhoto(row) {
   proxy.$modal.confirm("确认删除这张照片吗？").then(() => delPhoto(row.photoId)).then(() => {
      proxy.$modal.msgSuccess("已删除")
      loadPhotos()
   }).catch(() => { })
}

loadMatches()
loadPhotos()
</script>

<style scoped>
.hint { margin-top: 4px; color: var(--el-text-color-secondary); font-size: 12px; line-height: 18px; }
.mb8 { margin-bottom: 8px; }
</style>
