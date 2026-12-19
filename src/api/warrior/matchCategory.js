import request from '@/utils/request'
export const listMatchCategories = () => request({url:'/warrior/matchCategory/list',method:'get'})
export const matchCategoryOptions = () => request({url:'/warrior/matchCategory/options',method:'get'})
export const addMatchCategory = data => request({url:'/warrior/matchCategory',method:'post',data})
export const updateMatchCategory = data => request({url:'/warrior/matchCategory/'+data.id,method:'put',data})
export const removeMatchCategory = id => request({url:'/warrior/matchCategory/'+id,method:'delete'})
