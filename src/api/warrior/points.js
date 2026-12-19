import request from '@/utils/request'

// 查询积分明细列表
export function listWtPointsRecord(query) {
  return request({
    url: '/warrior/points/list',
    method: 'get',
    params: query
  })
}





