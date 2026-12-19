import request from '@/utils/request'

// 查询商品列表
export function listWtProduct(query) {
  return request({
    url: '/warrior/product/list',
    method: 'get',
    params: query
  })
}


// 查询商品详细
export function getWtProduct(productId) {
  return request({
    url: '/warrior/product/' + productId,
    method: 'get'
  })
}

// 新增商品
export function addWtProduct(data) {
  return request({
    url: '/warrior/product',
    method: 'post',
    data: data
  })
}

// 修改商品
export function updateWtProduct(data) {
  return request({
    url: '/warrior/product',
    method: 'put',
    data: data
  })
}

// 删除商品
export function delWtProduct(productId) {
  return request({
    url: '/warrior/product/' + productId,
    method: 'delete'
  })
}
