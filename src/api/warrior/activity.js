import request from '@/utils/request'

// 查询活动列表
export function listWtActivity(query) {
  return request({
    url: '/warrior/activity/list',
    method: 'get',
    params: query
  })
}

// 查询活动全部（不分页，用于下拉）
export function allWtActivity(query) {
  return request({
    url: '/warrior/activity/all',
    method: 'get',
    params: query
  })
}

// 查询活动详细
export function getWtActivity(activityId) {
  return request({
    url: '/warrior/activity/' + activityId,
    method: 'get'
  })
}

// 新增活动
export function addWtActivity(data) {
  return request({
    url: '/warrior/activity',
    method: 'post',
    data: data
  })
}

// 修改活动
export function updateWtActivity(data) {
  return request({
    url: '/warrior/activity',
    method: 'put',
    data: data
  })
}

// 删除活动
export function delWtActivity(activityId) {
  return request({
    url: '/warrior/activity/' + activityId,
    method: 'delete'
  })
}
