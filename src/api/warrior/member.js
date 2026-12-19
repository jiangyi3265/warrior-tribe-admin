import request from '@/utils/request'

// 查询会员列表
export function listWtMember(query) {
  return request({
    url: '/warrior/member/list',
    method: 'get',
    params: query
  })
}

// 查询会员全部（不分页，用于下拉）
export function allWtMember(query) {
  return request({
    url: '/warrior/member/all',
    method: 'get',
    params: query
  })
}

// 查询会员详细
export function getWtMember(memberId) {
  return request({
    url: '/warrior/member/' + memberId,
    method: 'get'
  })
}

// 新增会员
export function addWtMember(data) {
  return request({
    url: '/warrior/member',
    method: 'post',
    data: data
  })
}

// 修改会员
export function updateWtMember(data) {
  return request({
    url: '/warrior/member',
    method: 'put',
    data: data
  })
}

// 删除会员
export function delWtMember(memberId) {
  return request({
    url: '/warrior/member/' + memberId,
    method: 'delete'
  })
}
