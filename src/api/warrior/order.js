import request from '@/utils/request'

// 查询商城订单列表
export function listWtOrder(query) {
  return request({
    url: '/warrior/order/list',
    method: 'get',
    params: query
  })
}





// 删除商城订单
export function delWtOrder(orderId) {
  return request({
    url: '/warrior/order/' + orderId,
    method: 'delete'
  })
}
