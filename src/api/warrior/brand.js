import request from '@/utils/request'

// 查询赛事品牌列表
export function listWtBrand(query) {
  return request({
    url: '/warrior/brand/list',
    method: 'get',
    params: query
  })
}

// 查询赛事品牌全部（不分页，用于下拉）
export function allWtBrand(query) {
  return request({
    url: '/warrior/brand/all',
    method: 'get',
    params: query
  })
}

// 查询赛事品牌详细
export function getWtBrand(brandId) {
  return request({
    url: '/warrior/brand/' + brandId,
    method: 'get'
  })
}

// 新增赛事品牌
export function addWtBrand(data) {
  return request({
    url: '/warrior/brand',
    method: 'post',
    data: data
  })
}

// 修改赛事品牌
export function updateWtBrand(data) {
  return request({
    url: '/warrior/brand',
    method: 'put',
    data: data
  })
}

// 删除赛事品牌
export function delWtBrand(brandId) {
  return request({
    url: '/warrior/brand/' + brandId,
    method: 'delete'
  })
}
