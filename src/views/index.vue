<template>
   <div class="app-container home">
      <div class="home-header">
         <div>
            <h2 class="home-title">勇士部落运营工作台</h2>
            <p class="home-sub">小程序端产生的报名、订单、工单会实时汇总到这里</p>
         </div>
         <el-button icon="Refresh" :loading="loading" @click="loadOverview">刷新</el-button>
      </div>

      <el-row :gutter="16" v-loading="loading">
         <el-col v-for="card in cards" :key="card.key" :xs="12" :sm="8" :md="6" :lg="4" class="stat-col">
            <el-card shadow="hover" class="stat-card" :class="{ clickable: !!card.to }" @click="go(card)">
               <div class="stat-label">{{ card.label }}</div>
               <div class="stat-value" :style="{ color: card.color }">{{ card.value }}</div>
               <div class="stat-hint">{{ card.hint }}</div>
            </el-card>
         </el-col>
      </el-row>

      <el-row :gutter="16" class="todo-row">
         <el-col :xs="24" :md="12">
            <el-card shadow="never">
               <template #header><span class="card-title">待办</span></template>
               <div v-if="!todos.length" class="empty-todo">暂无待办，一切都处理完了</div>
               <div v-for="todo in todos" :key="todo.label" class="todo-item" @click="router.push(todo.to)">
                  <el-tag :type="todo.type">{{ todo.count }}</el-tag>
                  <span class="todo-label">{{ todo.label }}</span>
                  <el-icon class="todo-arrow"><ArrowRight /></el-icon>
               </div>
            </el-card>
         </el-col>
         <el-col :xs="24" :md="12">
            <el-card shadow="never">
               <template #header><span class="card-title">常用入口</span></template>
               <div class="shortcut-grid">
                  <el-button v-for="s in shortcuts" :key="s.to" plain @click="router.push(s.to)">{{ s.label }}</el-button>
               </div>
            </el-card>
         </el-col>
      </el-row>
   </div>
</template>

<script setup name="Index">
import { ArrowRight } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { getOverview } from '@/api/warrior/ops'

const router = useRouter()
const loading = ref(true)
const stats = ref({})

const num = key => Number(stats.value[key] || 0)

const allCards = computed(() => [
   { key: 'memberTotal', label: '会员总数', value: num('memberTotal'), hint: `今日新增 ${num('memberToday')}`, color: '#409eff', to: '/warrior/member' },
   { key: 'matchOpen', label: '报名中赛事', value: num('matchOpen'), hint: '小程序可见', color: '#67c23a', to: '/warrior/match' },
   { key: 'signupTotal', label: '赛事报名', value: num('signupTotal'), hint: `待审核 ${num('signupPending')}`, color: '#e6a23c', to: '/warrior/signup' },
   { key: 'actSignupTotal', label: '活动报名', value: num('actSignupTotal'), hint: '社群活动与营地', color: '#909399', to: '/warrior/activitySignup' },
   { key: 'orderTotal', label: '商城订单', value: num('orderTotal'), hint: `待发货 ${num('orderToShip')}`, color: '#f56c6c', to: '/warrior/order' },
   { key: 'orderAmount', label: '订单金额', value: '￥' + Number(stats.value.orderAmount || 0).toFixed(2), hint: `已退 ￥${Number(stats.value.refundedAmount || 0).toFixed(2)}`, color: '#409eff', to: '/warrior/payment' }
])

// 看板按调用者的权限裁剪：没有那一页的查看权限，后端就不下发那几个字段。
// 拿不到字段时不能渲染成 0——那会把「你没权限看」显示成「平台一单都没有」，
// 只管工单的运营会以为出大事了。
const cards = computed(() => allCards.value.filter(card => {
   return stats.value[card.key] !== undefined && stats.value[card.key] !== null
}))

const todos = computed(() => {
   const list = []
   if (num('signupPending')) list.push({ label: '条赛事报名待审核', count: num('signupPending'), type: 'warning', to: '/warrior/signup' })
   if (num('orderToShip')) list.push({ label: '笔订单待发货', count: num('orderToShip'), type: 'danger', to: '/warrior/order' })
   if (num('ticketPending')) list.push({ label: '条服务工单待处理', count: num('ticketPending'), type: 'primary', to: '/warrior/ticket' })
   // 已收款但业务单据没更新，钱在商户号里悬着，必须最先处理
   if (num('paymentFailed')) list.push({ label: '笔支付入账异常待处理', count: num('paymentFailed'), type: 'danger', to: '/warrior/payment' })
   return list
})

const shortcuts = [
   { label: '赛事管理', to: '/warrior/match' },
   { label: '赛事报名', to: '/warrior/signup' },
   { label: '商城订单', to: '/warrior/order' },
   { label: '服务工单', to: '/warrior/ticket' },
   { label: '会员管理', to: '/warrior/member' },
   { label: '支付流水', to: '/warrior/payment' },
   { label: '首页内容', to: '/warrior/banner' }
]

function go(card) {
   if (card.to) router.push(card.to)
}

function loadOverview() {
   loading.value = true
   getOverview().then(res => {
      stats.value = res.data || {}
   }).catch(() => {}).finally(() => {
      loading.value = false
   })
}

loadOverview()
</script>

<style scoped lang="scss">
.home-header {
   display: flex;
   align-items: flex-start;
   justify-content: space-between;
   margin-bottom: 18px;
}

.home-title {
   margin: 0;
   font-size: 20px;
   font-weight: 600;
   color: #303133;
}

.home-sub {
   margin: 6px 0 0;
   font-size: 13px;
   color: #909399;
}

.stat-col {
   margin-bottom: 16px;
}

.stat-card {
   text-align: center;

   &.clickable {
      cursor: pointer;
   }
}

.stat-label {
   font-size: 13px;
   color: #909399;
}

.stat-value {
   margin: 8px 0 4px;
   font-size: 26px;
   font-weight: 600;
   line-height: 1.2;
}

.stat-hint {
   font-size: 12px;
   color: #c0c4cc;
}

.todo-row {
   margin-top: 4px;
}

.card-title {
   font-weight: 600;
}

.todo-item {
   display: flex;
   align-items: center;
   gap: 10px;
   padding: 10px 4px;
   cursor: pointer;
   border-bottom: 1px solid #f0f2f5;

   &:last-child {
      border-bottom: 0;
   }

   &:hover {
      background: #f5f7fa;
   }
}

.todo-label {
   flex: 1;
   color: #606266;
}

.todo-arrow {
   color: #c0c4cc;
}

.empty-todo {
   padding: 16px 4px;
   color: #909399;
   font-size: 13px;
}

.shortcut-grid {
   display: flex;
   flex-wrap: wrap;
   gap: 10px;
}
</style>
