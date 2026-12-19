import request from '@/utils/request'

// 查询服务工单列表
export function listWtTicket(query) {
  return request({
    url: '/warrior/ticket/list',
    method: 'get',
    params: query
  })
}





// 删除服务工单
export function delWtTicket(ticketId) {
  return request({
    url: '/warrior/ticket/' + ticketId,
    method: 'delete'
  })
}
