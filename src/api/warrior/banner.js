import request from '@/utils/request'

// 查询首页内容列表
export function listWtBanner(query) {
  return request({
    url: '/warrior/banner/list',
    method: 'get',
    params: query
  })
}


// 查询首页内容详细
export function getWtBanner(bannerId) {
  return request({
    url: '/warrior/banner/' + bannerId,
    method: 'get'
  })
}

// 新增首页内容
export function addWtBanner(data) {
  return request({
    url: '/warrior/banner',
    method: 'post',
    data: data
  })
}

// 修改首页内容
export function updateWtBanner(data) {
  return request({
    url: '/warrior/banner',
    method: 'put',
    data: data
  })
}

// 删除首页内容
export function delWtBanner(bannerId) {
  return request({
    url: '/warrior/banner/' + bannerId,
    method: 'delete'
  })
}
