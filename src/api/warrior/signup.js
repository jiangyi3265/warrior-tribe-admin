import request from '@/utils/request'

export function getWtSignup(signupId) {
  return request({ url: '/warrior/signup/' + signupId, method: 'get' })
}

// 查询赛事报名列表
export function listWtSignup(query) {
  return request({
    url: '/warrior/signup/list',
    method: 'get',
    params: query
  })
}





// 删除赛事报名
export function delWtSignup(signupId) {
  return request({
    url: '/warrior/signup/' + signupId,
    method: 'delete'
  })
}
