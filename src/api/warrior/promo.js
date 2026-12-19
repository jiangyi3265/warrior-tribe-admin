import request from '@/utils/request'

/* ============================ 总览 ============================ */

export function getDistSummary(params) {
  return request({ url: '/warrior/dist/summary', method: 'get', params })
}

// 上线就绪自检：哪些前置条件没满足、缺了会怎样、去哪里补
export function getDistReadiness() {
  return request({ url: '/warrior/dist/readiness', method: 'get' })
}

/* ============================ 推广人 ============================ */

export function listDistributor(query) {
  return request({ url: '/warrior/dist/distributor/list', method: 'get', params: query })
}

// 详情会解密真实姓名与收款账号，所以后端挂在「审核」权限上而不是「查看」
export function getDistributor(distributorId) {
  return request({ url: '/warrior/dist/distributor/' + distributorId, method: 'get' })
}

export function approveDistributor(distributorId, data) {
  return request({ url: '/warrior/dist/distributor/' + distributorId + '/approve', method: 'post', data })
}

export function rejectDistributor(distributorId, data) {
  return request({ url: '/warrior/dist/distributor/' + distributorId + '/reject', method: 'post', data })
}

export function suspendDistributor(distributorId, data) {
  return request({ url: '/warrior/dist/distributor/' + distributorId + '/suspend', method: 'post', data })
}

export function resumeDistributor(distributorId) {
  return request({ url: '/warrior/dist/distributor/' + distributorId + '/resume', method: 'post' })
}

export function removeDistributor(distributorId, data) {
  return request({ url: '/warrior/dist/distributor/' + distributorId + '/remove', method: 'post', data })
}

export function freezeDistributor(distributorId, data) {
  return request({ url: '/warrior/dist/distributor/' + distributorId + '/freeze', method: 'post', data })
}

export function unfreezeDistributor(distributorId) {
  return request({ url: '/warrior/dist/distributor/' + distributorId + '/unfreeze', method: 'post' })
}

export function createDistributor(data) {
  return request({ url: '/warrior/dist/distributor', method: 'post', data })
}

/* ============================ 买家归属 ============================ */

export function listRelation(query) {
  return request({ url: '/warrior/dist/relation/list', method: 'get', params: query })
}

export function assignRelation(data) {
  return request({ url: '/warrior/dist/relation/assign', method: 'post', data })
}

export function unbindRelation(data) {
  return request({ url: '/warrior/dist/relation/unbind', method: 'post', data })
}

// 归属日志：客服回答「我扫了他的码为什么没算给他」时照着念
export function listRelationLogs(params) {
  return request({ url: '/warrior/dist/relation/logs', method: 'get', params })
}

/* ============================ 规则 ============================ */

export function listRule(query) {
  return request({ url: '/warrior/dist/rule/list', method: 'get', params: query })
}

export function saveRule(data) {
  return request({ url: '/warrior/dist/rule', method: 'post', data })
}

export function delRule(ruleIds) {
  return request({ url: '/warrior/dist/rule/' + ruleIds, method: 'delete' })
}

/* ============================ 奖励 ============================ */

export function listCommission(query) {
  return request({ url: '/warrior/dist/commission/list', method: 'get', params: query })
}

// 幂等，已经算过的层级不会重复产生，可以放心点第二次
export function accrueCommission(data) {
  return request({ url: '/warrior/dist/commission/accrue', method: 'post', data })
}

// 单笔交易的完整链路：下单快照 + 各级奖励
export function traceCommission(outTradeNo) {
  return request({ url: '/warrior/dist/trace/' + outTradeNo, method: 'get' })
}

export function listSnapshot(params) {
  return request({ url: '/warrior/dist/snapshot/list', method: 'get', params })
}

export function listAccountLogs(distributorId, params) {
  return request({ url: '/warrior/dist/account/' + distributorId + '/logs', method: 'get', params })
}

export function reconcileDist() {
  return request({ url: '/warrior/dist/reconcile', method: 'post' })
}

/* ============================ 提现 ============================ */

export function listWithdraw(query) {
  return request({ url: '/warrior/dist/withdraw/list', method: 'get', params: query })
}

// 详情才返回收款账号，后端会记一条查看日志
export function getWithdraw(withdrawId) {
  return request({ url: '/warrior/dist/withdraw/' + withdrawId, method: 'get' })
}

export function approveWithdraw(withdrawId, data) {
  return request({ url: '/warrior/dist/withdraw/' + withdrawId + '/approve', method: 'post', data })
}

export function rejectWithdraw(withdrawId, data) {
  return request({ url: '/warrior/dist/withdraw/' + withdrawId + '/reject', method: 'post', data })
}

// 领单：抢到这一步的人才是去银行转账的人
export function startPayingWithdraw(withdrawId) {
  return request({ url: '/warrior/dist/withdraw/' + withdrawId + '/paying', method: 'post' })
}

export function markWithdrawPaid(withdrawId, data) {
  return request({ url: '/warrior/dist/withdraw/' + withdrawId + '/paid', method: 'post', data })
}

// 银行退票 / 凭证填错时的出口：钱退回可提现，原凭证号留在失败原因里
export function revokeWithdrawPaid(withdrawId, data) {
  return request({ url: '/warrior/dist/withdraw/' + withdrawId + '/revoke', method: 'post', data })
}

export function markWithdrawFailed(withdrawId, data) {
  return request({ url: '/warrior/dist/withdraw/' + withdrawId + '/failed', method: 'post', data })
}

/* ============================ 推广码 ============================ */

export function listScene(query) {
  return request({ url: '/warrior/dist/scene/list', method: 'get', params: query })
}

export function invalidateScene(data) {
  return request({ url: '/warrior/dist/scene/invalidate', method: 'post', data })
}
