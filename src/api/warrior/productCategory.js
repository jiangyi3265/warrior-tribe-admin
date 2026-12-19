import request from '@/utils/request'

// 查询商品分类列表
export function listWtProductCategory(query) {
  return request({
    url: '/warrior/productCategory/list',
    method: 'get',
    params: query
  })
}

// 查询商品分类全部（不分页，用于下拉）
export function allWtProductCategory(query) {
  return request({
    url: '/warrior/productCategory/all',
    method: 'get',
    params: query
  })
}

// 查询商品分类详细
export function getWtProductCategory(categoryId) {
  return request({
    url: '/warrior/productCategory/' + categoryId,
    method: 'get'
  })
}

// 新增商品分类
export function addWtProductCategory(data) {
  return request({
    url: '/warrior/productCategory',
    method: 'post',
    data: data
  })
}

// 修改商品分类
export function updateWtProductCategory(data) {
  return request({
    url: '/warrior/productCategory',
    method: 'put',
    data: data
  })
}

// 删除商品分类
export function delWtProductCategory(categoryId) {
  return request({
    url: '/warrior/productCategory/' + categoryId,
    method: 'delete'
  })
}
