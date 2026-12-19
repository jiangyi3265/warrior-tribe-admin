import request from '@/utils/request'
export const previewCheckIn = data => request({ url:'/warrior/checkin/preview', method:'post', data })
export const confirmCheckIn = data => request({ url:'/warrior/checkin/confirm', method:'post', data })
export const getCheckInStaff = id => request({ url:`/warrior/checkin/staff/${id}`, method:'get' })
export const setCheckInStaff = (id,enabled) => request({ url:`/warrior/checkin/staff/${id}`, method:'put', data:{enabled} })
