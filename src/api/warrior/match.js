import request from '@/utils/request'

// 查询赛事列表
export function listWtMatch(query) {
  return request({
    url: '/warrior/match/list',
    method: 'get',
    params: query
  })
}

// 查询赛事全部（不分页，用于下拉）
export function allWtMatch(query) {
  return request({
    url: '/warrior/match/all',
    method: 'get',
    params: query
  })
}

// 查询赛事详细
export function getWtMatch(matchId) {
  return request({
    url: '/warrior/match/' + matchId,
    method: 'get'
  })
}

// 新增赛事
export function addWtMatch(data) {
  return request({
    url: '/warrior/match',
    method: 'post',
    data: data
  })
}

// 修改赛事
export function updateWtMatch(data) {
  return request({
    url: '/warrior/match',
    method: 'put',
    data: data
  })
}

// 删除赛事
export function delWtMatch(matchId) {
  return request({
    url: '/warrior/match/' + matchId,
    method: 'delete'
  })
}
