import request from '@/utils/request'

// 后台首页统计
export function getOverview() {
  return request({
    url: '/warrior/ops/overview',
    method: 'get'
  })
}

/* ---------------------------- 赛事报名 ---------------------------- */

// 赛事报名审核（0待审核 1已确认 2已取消）
export function auditSignup(data) {
  return request({
    url: '/warrior/ops/signup/audit',
    method: 'post',
    data: data
  })
}

// 录入号码布 / 成绩 / 证书
export function recordResult(data) {
  return request({
    url: '/warrior/ops/signup/result',
    method: 'post',
    data: data
  })
}

// 现场检录
export function signupCheckIn(data) {
  return request({
    url: '/warrior/ops/signup/checkin',
    method: 'post',
    data: data
  })
}

/* ---------------------------- 活动报名 ---------------------------- */

export function auditActivitySignup(data) {
  return request({
    url: '/warrior/ops/actsignup/audit',
    method: 'post',
    data: data
  })
}

/* ---------------------------- 订单 ---------------------------- */

// 订单发货
export function shipOrder(data) {
  return request({
    url: '/warrior/ops/order/ship',
    method: 'post',
    data: data
  })
}

// 订单完成
export function finishOrder(orderId) {
  return request({
    url: '/warrior/ops/order/finish/' + orderId,
    method: 'post'
  })
}

// 订单取消（回补库存）
export function cancelOrder(orderId) {
  return request({
    url: '/warrior/ops/order/cancel/' + orderId,
    method: 'post'
  })
}

// 订单明细
export function getOrderItems(orderId) {
  return request({
    url: '/warrior/ops/order/items/' + orderId,
    method: 'get'
  })
}

// 从回收站恢复误删订单
export function restoreOrder(orderId) {
  return request({
    url: '/warrior/order/restore/' + orderId,
    method: 'post'
  })
}

// 回收站列表
export function listDeletedOrders(query) {
  return request({
    url: '/warrior/order/recycle',
    method: 'get',
    params: query
  })
}

/* ---------------------------- 退款与支付流水 ---------------------------- */

// 发起原路退款；不传 refundAmount 表示全额退
export function requestRefund(data) {
  return request({
    url: '/warrior/ops/refund',
    method: 'post',
    data: data
  })
}

// 按商户单号退款：入账异常的流水业务态已经变了，走常规退款会被业务校验拦住，
// 只能凭支付流水本身退。支付流水页统一走这个接口。
export function refundByTradeNo(data) {
  return request({
    url: '/warrior/ops/payment/refund',
    method: 'post',
    data: data
  })
}

// 支付流水列表
export function listPayments(query) {
  return request({
    url: '/warrior/ops/payment/list',
    method: 'get',
    params: query
  })
}

// 财务口径汇总
export function getPaymentSummary(params) {
  return request({
    url: '/warrior/ops/payment/summary',
    method: 'get',
    params: params
  })
}

// 入账异常手工补单
export function retrySettlement(outTradeNo) {
  return request({
    url: '/warrior/ops/payment/retry',
    method: 'post',
    data: { outTradeNo: outTradeNo }
  })
}

// 向微信查单核对
export function queryTradeState(outTradeNo) {
  return request({
    url: '/warrior/ops/payment/query/' + outTradeNo,
    method: 'get'
  })
}

// 立即执行一轮闭环任务
export function runScheduler() {
  return request({
    url: '/warrior/ops/scheduler/run',
    method: 'post'
  })
}

/* ---------------------------- 运营自救 ---------------------------- */

// 赛事取消/延期：给所有已支付报名批量原路退款
export function batchRefundMatch(data) {
  return request({ url: '/warrior/ops/match/batch-refund', method: 'post', data: data })
}

// 发错货：撤回发货状态，清掉快递信息重新发
export function revertShipment(orderId) {
  return request({ url: '/warrior/ops/order/revert-ship/' + orderId, method: 'post' })
}

// 快递单号填错：只改快递信息，不动订单状态
export function updateExpress(data) {
  return request({ url: '/warrior/ops/order/express', method: 'post', data: data })
}

// 客服全链路：凭手机号/昵称/会员ID 拉出一个人的全部业务记录
export function memberTimeline(keyword) {
  return request({ url: '/warrior/ops/member/timeline', method: 'get', params: { keyword } })
}

// 手工补报名：用户付了钱但没报上时的兜底
export function manualSignup(data) {
  return request({ url: '/warrior/ops/signup/manual', method: 'post', data: data })
}

/* ---------------------------- 参赛照片 ---------------------------- */

export function listPhotos(query) {
  return request({ url: '/warrior/ops/photo/list', method: 'get', params: query })
}

export function addPhotos(data) {
  return request({ url: '/warrior/ops/photo/add', method: 'post', data: data })
}

export function delPhoto(photoId) {
  return request({ url: '/warrior/ops/photo/' + photoId, method: 'delete' })
}

/* ---------------------------- 服务工单 ---------------------------- */

export function handleTicket(data) {
  return request({
    url: '/warrior/ops/ticket/handle',
    method: 'post',
    data: data
  })
}

/* ---------------------------- 会员 ---------------------------- */

// 积分调整
export function adjustPoints(data) {
  return request({
    url: '/warrior/ops/points/adjust',
    method: 'post',
    data: data
  })
}

// 权益发放
export function grantBenefit(data) {
  return request({
    url: '/warrior/ops/benefit/grant',
    method: 'post',
    data: data
  })
}

// 查看会员已有权益
export function getMemberBenefits(memberId) {
  return request({
    url: '/warrior/ops/benefit/member/' + memberId,
    method: 'get'
  })
}

/* ---------------------------- 赛事组别 ---------------------------- */

export function getMatchProjects(matchId) {
  return request({
    url: '/warrior/ops/match/projects/' + matchId,
    method: 'get'
  })
}
