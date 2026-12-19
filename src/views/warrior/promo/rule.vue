<template>
   <div class="app-container">
      <el-alert type="warning" :closable="false" show-icon class="mb8"
         title="改比例就是改钱，请先看清这三条">
         <template #default>
            <div>1. 修改只影响之后新产生的订单。已经下过的单子按当时的快照结算，不会被追溯改动。</div>
            <div>2. 当前版本最多 {{ codeMaxLevel }} 级。更多层级需要评估后由技术改代码常量并发版，不能靠配置打开。</div>
            <div>3. 单品/单赛事的比例优先于该类型的通用比例；某一级没配比例，更深的层级会在那里截断。</div>
         </template>
      </el-alert>

      <!--
         就绪清单放在这一页的最上面：运营改比例之前，先让他看到
         「你配了比例也不会有钱产生，因为定时任务没开」这类事。
      -->
      <div v-if="readiness.items && readiness.items.length" class="readiness"
         :class="{ blocked: readiness.blockedCount > 0 }">
         <div class="readiness-head">
            <span class="readiness-title">
               {{ readiness.blockedCount > 0 ? `有 ${readiness.blockedCount} 项没就绪，功能跑不起来`
                  : readiness.warnCount > 0 ? `可以用，但有 ${readiness.warnCount} 项需要留意` : '全部就绪' }}
            </span>
            <el-button link type="primary" @click="loadReadiness">重新检查</el-button>
         </div>
         <div v-for="(row, i) in readiness.items" :key="i" class="readiness-row">
            <el-tag :type="levelTag(row.level)" size="small" class="readiness-tag">
               {{ row.level === 'ok' ? '就绪' : row.level === 'warn' ? '留意' : '阻塞' }}
            </el-tag>
            <div class="readiness-body">
               <div class="readiness-name">{{ row.name }}</div>
               <div v-if="row.impact" class="readiness-impact">{{ row.impact }}</div>
               <div v-if="row.howto" class="readiness-howto">→ {{ row.howto }}</div>
            </div>
         </div>
      </div>

      <el-row :gutter="12" class="summary-row">
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">功能状态</div>
               <div class="summary-value" :class="enabled ? 'ok' : 'danger'">{{ enabled ? '已开启' : '未开启' }}</div>
               <div class="summary-hint">warrior.distribution.enabled</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">生效层级</div>
               <div class="summary-value">{{ maxLevel }} 级</div>
               <div class="summary-hint">代码上限 {{ codeMaxLevel }} 级</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">冷静期</div>
               <div class="summary-value">{{ coolingDays }} 天</div>
               <div class="summary-hint">订单完成后还需等待的天数</div>
            </div>
         </el-col>
         <el-col :xs="12" :sm="6">
            <div class="summary-card">
               <div class="summary-label">参与业务</div>
               <div class="summary-value small-value">{{ bizText }}</div>
               <div class="summary-hint">未列出的类型不产生奖励</div>
            </div>
         </el-col>
      </el-row>

      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="82px">
         <el-form-item label="业务类型" prop="bizType">
            <el-select v-model="queryParams.bizType" placeholder="全部" clearable style="width: 140px">
               <el-option v-for="d in wt_payment_business" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="层级" prop="level">
            <el-select v-model="queryParams.level" placeholder="全部" clearable style="width: 130px">
               <el-option v-for="d in wt_dist_level" :key="d.value" :label="d.label" :value="Number(d.value)" />
            </el-select>
         </el-form-item>
         <el-form-item label="启用" prop="enabled">
            <el-select v-model="queryParams.enabled" placeholder="全部" clearable style="width: 110px">
               <el-option label="启用" value="1" />
               <el-option label="停用" value="0" />
            </el-select>
         </el-form-item>
         <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
         </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Plus" v-hasPermi="['warrior:dist:rule']" @click="openForm(null)">
               新增比例
            </el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Delete" :disabled="!ids.length" v-hasPermi="['warrior:dist:rule']"
               @click="handleDelete">删除</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="list" @selection-change="onSelect">
         <el-table-column type="selection" width="46" align="center" />
         <el-table-column label="业务类型" width="120" align="center">
            <template #default="scope">
               <dict-tag :options="wt_payment_business" :value="scope.row.bizType" />
            </template>
         </el-table-column>
         <el-table-column label="生效范围" min-width="180">
            <template #default="scope">
               <span v-if="!scope.row.bizId">该类型全部</span>
               <span v-else>{{ scope.row.bizName || ('对象 #' + scope.row.bizId) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="层级" width="110" align="center">
            <template #default="scope">
               <dict-tag :options="wt_dist_level" :value="String(scope.row.level)" />
            </template>
         </el-table-column>
         <el-table-column label="比例" width="110" align="center">
            <template #default="scope"><b>{{ percent(scope.row.rate) }}</b></template>
         </el-table-column>
         <el-table-column label="示例：100 元订单" width="150" align="right">
            <template #default="scope">￥{{ (Number(scope.row.rate || 0) * 100).toFixed(2) }}</template>
         </el-table-column>
         <el-table-column label="状态" width="90" align="center">
            <template #default="scope">
               <el-tag :type="scope.row.enabled === '1' ? 'success' : 'info'" size="small">
                  {{ scope.row.enabled === '1' ? '启用' : '停用' }}
               </el-tag>
            </template>
         </el-table-column>
         <el-table-column label="版本" width="80" align="center">
            <template #default="scope">v{{ scope.row.configVersion }}</template>
         </el-table-column>
         <el-table-column label="最后修改" prop="updateTime" width="160">
            <template #default="scope">{{ scope.row.updateTime || scope.row.createTime }}</template>
         </el-table-column>
         <el-table-column label="修改人" width="100">
            <template #default="scope">{{ scope.row.updateBy || scope.row.createBy || '—' }}</template>
         </el-table-column>
         <el-table-column label="操作" width="90" fixed="right">
            <template #default="scope">
               <el-button link type="primary" v-hasPermi="['warrior:dist:rule']" @click="openForm(scope.row)">
                  修改
               </el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <!--
         推广码放在这一页而不是单独开一个菜单：
         运营会来这里的原因只有一个——改了比例或改了商品，需要把旧海报作废掉重生成。
         把「改规则」和「作废旧物料」摆在一起，才不会改完比例转身就忘。
      -->
      <div class="scene-block">
         <div class="scene-head">
            <span class="scene-title">推广码与海报</span>
            <span class="scene-hint">
               商品改了价格或封面后，旧海报上的信息就是错的。作废之后系统会重新生成，短码保持不变，已发出去的链接仍然有效。
            </span>
         </div>
         <el-form :inline="true" class="mb8">
            <el-form-item label="业务类型">
               <el-select v-model="sceneQuery.bizType" placeholder="全部" clearable style="width: 130px"
                  @change="getScenes">
                  <el-option v-for="d in wt_payment_business" :key="d.value" :label="d.label" :value="d.value" />
               </el-select>
            </el-form-item>
            <el-form-item label="对象ID">
               <el-input v-model="sceneQuery.bizId" placeholder="商品/赛事/活动ID" clearable style="width: 150px"
                  @keyup.enter="getScenes" />
            </el-form-item>
            <el-form-item>
               <el-button type="primary" icon="Search" @click="getScenes">查询</el-button>
               <el-button type="warning" icon="RefreshLeft" v-hasPermi="['warrior:dist:rule']"
                  :disabled="!sceneQuery.bizType || !sceneQuery.bizId" @click="handleInvalidate">
                  作废这个对象的海报
               </el-button>
            </el-form-item>
         </el-form>
         <el-table v-loading="sceneLoading" :data="scenes" size="small" max-height="320">
            <el-table-column label="推广码" prop="sceneCode" width="110" />
            <el-table-column label="推广人" prop="distributorName" min-width="120">
               <template #default="scope">{{ scope.row.distributorName || '—' }}</template>
            </el-table-column>
            <el-table-column label="推广对象" prop="bizName" min-width="160" show-overflow-tooltip />
            <el-table-column label="生成状态" width="100" align="center">
               <template #default="scope">
                  <el-tag :type="genTagType(scope.row.genStatus)" size="small">
                     {{ genStatusText(scope.row.genStatus) }}
                  </el-tag>
               </template>
            </el-table-column>
            <el-table-column label="失败原因" prop="failReason" min-width="160" show-overflow-tooltip>
               <template #default="scope">{{ scope.row.failReason || '—' }}</template>
            </el-table-column>
            <el-table-column label="被扫" prop="scanCount" width="70" align="center" />
            <el-table-column label="绑定" prop="bindCount" width="70" align="center" />
            <el-table-column label="状态" width="80" align="center">
               <template #default="scope">
                  <el-tag :type="scope.row.status === '0' ? 'success' : 'info'" size="small">
                     {{ scope.row.status === '0' ? '启用' : '停用' }}
                  </el-tag>
               </template>
            </el-table-column>
         </el-table>
         <el-empty v-if="!sceneLoading && !scenes.length" description="还没有生成过推广码" :image-size="60" />
      </div>

      <el-dialog :title="form.ruleId ? '修改奖励比例' : '新增奖励比例'" v-model="open" width="520px" append-to-body>
         <el-form :model="form" label-width="110px">
            <el-form-item label="业务类型">
               <el-select v-model="form.bizType" placeholder="请选择" style="width: 100%"
                  :disabled="!!form.ruleId">
                  <el-option v-for="d in wt_payment_business" :key="d.value" :label="d.label" :value="d.value" />
               </el-select>
            </el-form-item>
            <el-form-item label="生效范围">
               <el-input v-model="form.bizId" :disabled="!!form.ruleId"
                  placeholder="0 = 该类型全部；填具体商品/赛事/活动ID则只对它生效" />
            </el-form-item>
            <el-form-item label="层级">
               <el-select v-model="form.level" placeholder="请选择" style="width: 100%" :disabled="!!form.ruleId">
                  <el-option v-for="n in codeMaxLevel" :key="n" :label="levelLabel(n)" :value="n" />
               </el-select>
            </el-form-item>
            <el-form-item label="比例">
               <el-input-number v-model="form.ratePercent" :min="form.level === 1 ? 10 : 0" :max="30" :precision="2" :step="1" controls-position="right" style="width:180px" /><span style="margin-left:8px">%</span>
               <div class="form-rate-help">直接推广可调 10%–30%，全部层级合计不超过 30%。不参与推广时关闭“启用”。</div>
            </el-form-item>
            <el-form-item label="启用">
               <el-switch v-model="form.enabled" active-value="1" inactive-value="0" />
            </el-form-item>
            <el-form-item label="备注">
               <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="为什么这么定，方便以后复盘" />
            </el-form-item>
         </el-form>
         <el-alert type="info" :closable="false"
            :title="`一笔 100 元的交易，这一级会产生 ￥${previewAmount} 的推广奖励。保存后规则版本会 +1，历史订单不受影响。`" />
         <template #footer>
            <el-button type="primary" :loading="saveLoading" @click="submitForm">确 定</el-button>
            <el-button @click="open = false">取 消</el-button>
         </template>
      </el-dialog>
   </div>
</template>

<script setup name="WtDistRule">
import {
   listRule, saveRule, delRule, getDistSummary, listScene, invalidateScene, getDistReadiness
} from "@/api/warrior/promo"

const { proxy } = getCurrentInstance()
const { wt_dist_level, wt_payment_business } = proxy.useDict("wt_dist_level", "wt_payment_business")

const list = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const ids = ref([])

const enabled = ref(false)
const maxLevel = ref(2)
const codeMaxLevel = ref(2)
const coolingDays = ref(15)
const businessTypes = ref([])

const open = ref(false)
const saveLoading = ref(false)
const form = ref({})

const readiness = ref({})
const scenes = ref([])
const sceneLoading = ref(false)
const sceneQuery = ref({ bizType: null, bizId: "" })

const BIZ_TEXT = { order: "商城商品", signup: "赛事报名", activity: "活动报名" }

const bizText = computed(() =>
   (businessTypes.value || []).map(t => BIZ_TEXT[t] || t).join(" / ") || "—"
)

const previewAmount = computed(() =>
   (Number(form.value.ratePercent || 0)).toFixed(2)
)

const data = reactive({
   queryParams: { pageNum: 1, pageSize: 10, bizType: null, level: null, enabled: null }
})
const { queryParams } = toRefs(data)

function percent(rate) {
   return (Number(rate || 0) * 100).toFixed(2).replace(/\.?0+$/, "") + "%"
}

function levelLabel(n) {
   return n === 1 ? "1 级（直接推荐）" : n === 2 ? "2 级（间接推荐）" : n + " 级"
}

const GEN_TEXT = { "0": "待生成", "1": "已生成", "2": "失败", "3": "生成中" }

function genStatusText(status) {
   return GEN_TEXT[status] || status
}

function genTagType(status) {
   return status === "1" ? "success" : status === "2" ? "danger" : "info"
}

function levelTag(level) {
   return level === "ok" ? "success" : level === "warn" ? "warning" : "danger"
}

function loadReadiness() {
   getDistReadiness().then(res => { readiness.value = res.data || {} }).catch(() => { })
}

function getScenes() {
   sceneLoading.value = true
   const query = { pageNum: 1, pageSize: 50 }
   if (sceneQuery.value.bizType) query.bizType = sceneQuery.value.bizType
   if (sceneQuery.value.bizId) query.bizId = sceneQuery.value.bizId
   listScene(query).then(res => {
      scenes.value = res.rows || []
   }).catch(() => { }).finally(() => { sceneLoading.value = false })
}

/** 作废只把海报置回待生成，短码保持不变——已经发出去的链接还得能识别 */
function handleInvalidate() {
   proxy.$modal.confirm(
      "将作废该对象下所有推广人的海报，系统会重新生成。推广码本身不变，已发出去的链接仍然有效。确认吗？"
   ).then(() => invalidateScene({
      bizType: sceneQuery.value.bizType,
      bizId: Number(sceneQuery.value.bizId)
   })).then(res => {
      proxy.$modal.msgSuccess(res.msg || "已作废")
      getScenes()
   }).catch(() => { })
}

function getList() {
   loading.value = true
   listRule(queryParams.value).then(response => {
      list.value = response.rows
      total.value = response.total
   }).catch(() => { }).finally(() => { loading.value = false })
   getDistSummary().then(res => {
      const d = res.data || {}
      enabled.value = !!d.enabled
      maxLevel.value = d.maxLevel || 0
      codeMaxLevel.value = d.codeMaxLevel || 2
      coolingDays.value = d.coolingDays || 0
      businessTypes.value = d.businessTypes || []
   }).catch(() => { })
}

function handleQuery() {
   queryParams.value.pageNum = 1
   getList()
}

function resetQuery() {
   proxy.resetForm("queryRef")
   handleQuery()
}

function onSelect(rows) {
   ids.value = rows.map(r => r.ruleId)
}

function openForm(row) {
   if (row) {
      form.value = {
         ruleId: row.ruleId,
         bizType: row.bizType,
         bizId: String(row.bizId),
         level: row.level,
         // 比例在库里是 0.0800 这种小数，让运营按百分比填，避免多打一个 0 就翻十倍
         ratePercent: Number((Number(row.rate) * 100).toFixed(2)),
         enabled: row.enabled,
         remark: row.remark
      }
   } else {
      form.value = { bizType: "order", bizId: "0", level: 1, ratePercent: 10, enabled: "1", remark: "" }
   }
   open.value = true
}

function submitForm() {
   const pct = Number(form.value.ratePercent)
   if (!Number.isFinite(pct) || pct < (form.value.level === 1 ? 10 : 0) || pct > 30) {
      proxy.$modal.msgError(form.value.level === 1 ? "直接推广比例请填写 10%–30%" : "奖励比例不能超过 30%")
      return
   }
   const rate = Number((pct / 100).toFixed(4))
   proxy.$modal.confirm(
      `确认把「${BIZ_TEXT[form.value.bizType] || form.value.bizType}」第 ${form.value.level} 级的奖励比例设为 ${pct}%？` +
      "\n只影响之后的新订单，历史订单按当时快照结算。"
   ).then(() => {
      saveLoading.value = true
      return saveRule({
         ruleId: form.value.ruleId,
         bizType: form.value.bizType,
         bizId: Number(form.value.bizId || 0),
         level: form.value.level,
         rate: rate,
         enabled: form.value.enabled,
         remark: form.value.remark
      })
   }).then(() => {
      open.value = false
      proxy.$modal.msgSuccess("已保存")
      getList()
   }).catch(() => { }).finally(() => { saveLoading.value = false })
}

function handleDelete() {
   proxy.$modal.confirm("删除后这一级不再产生奖励。历史订单不受影响。确认删除吗？")
      .then(() => delRule(ids.value.join(",")))
      .then(() => { getList(); proxy.$modal.msgSuccess("已删除") })
      .catch(() => { })
}

getList()
getScenes()
loadReadiness()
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

.summary-value.small-value {
   font-size: 15px;
   line-height: 30px;
}

.summary-value.ok {
   color: #67c23a;
}

.summary-value.danger {
   color: #f56c6c;
}

.summary-hint {
   font-size: 12px;
   color: #c0c4cc;
}

.mb8 {
   margin-bottom: 8px;
}

.readiness {
   margin-bottom: 14px;
   padding: 14px 16px;
   background: #fff;
   border: 1px solid #ebeef5;
   border-left: 3px solid #67c23a;
   border-radius: 6px;
}

.readiness.blocked {
   border-left-color: #f56c6c;
}

.readiness-head {
   display: flex;
   align-items: center;
   justify-content: space-between;
   margin-bottom: 10px;
}

.readiness-title {
   font-size: 15px;
   font-weight: 600;
   color: #303133;
}

.readiness-row {
   display: flex;
   gap: 10px;
   padding: 7px 0;
   border-top: 1px solid #f5f5f5;
}

.readiness-tag {
   flex: none;
   margin-top: 2px;
}

.readiness-body {
   flex: 1;
}

.readiness-name {
   font-size: 13.5px;
   color: #303133;
}

.readiness-impact {
   margin-top: 2px;
   font-size: 12.5px;
   color: #909399;
   line-height: 1.6;
}

.readiness-howto {
   margin-top: 2px;
   font-size: 12.5px;
   color: #409eff;
}

.scene-block {
   margin-top: 20px;
   padding: 16px;
   background: #fff;
   border: 1px solid #ebeef5;
   border-radius: 6px;
}

.scene-head {
   margin-bottom: 12px;
}

.scene-title {
   font-size: 15px;
   font-weight: 600;
   color: #303133;
}

.scene-hint {
   display: block;
   margin-top: 4px;
   font-size: 12px;
   color: #909399;
   line-height: 18px;
}
</style>
