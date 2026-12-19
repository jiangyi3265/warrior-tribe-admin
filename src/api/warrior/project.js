import request from '@/utils/request'




// 新增赛事项目
export function addWtMatchProject(data) {
  return request({
    url: '/warrior/project',
    method: 'post',
    data: data
  })
}

// 修改赛事项目
export function updateWtMatchProject(data) {
  return request({
    url: '/warrior/project',
    method: 'put',
    data: data
  })
}

// 删除赛事项目
export function delWtMatchProject(projectId) {
  return request({
    url: '/warrior/project/' + projectId,
    method: 'delete'
  })
}
