import request from '@/utils/request'

// 查询会员权益列表
export function listWtBenefit(query) {
  return request({
    url: '/warrior/benefit/list',
    method: 'get',
    params: query
  })
}

// 查询会员权益全部（不分页，用于下拉）
export function allWtBenefit(query) {
  return request({
    url: '/warrior/benefit/all',
    method: 'get',
    params: query
  })
}

// 查询会员权益详细
export function getWtBenefit(benefitId) {
  return request({
    url: '/warrior/benefit/' + benefitId,
    method: 'get'
  })
}

// 新增会员权益
export function addWtBenefit(data) {
  return request({
    url: '/warrior/benefit',
    method: 'post',
    data: data
  })
}

// 修改会员权益
export function updateWtBenefit(data) {
  return request({
    url: '/warrior/benefit',
    method: 'put',
    data: data
  })
}

// 删除会员权益
export function delWtBenefit(benefitId) {
  return request({
    url: '/warrior/benefit/' + benefitId,
    method: 'delete'
  })
}
