import request from '@/utils/request'

// 查询活动报名列表
export function listWtActivitySignup(query) {
  return request({
    url: '/warrior/activitySignup/list',
    method: 'get',
    params: query
  })
}





// 删除活动报名
export function delWtActivitySignup(signupId) {
  return request({
    url: '/warrior/activitySignup/' + signupId,
    method: 'delete'
  })
}
