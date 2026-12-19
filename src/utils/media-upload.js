import axios from 'axios'
import {getToken} from '@/utils/auth'
const baseUrl = import.meta.env.VITE_APP_BASE_API
export function mediaDisplayUrl(value) {
  const path = String(value || '')
  return path.startsWith('/profile/') ? baseUrl + path : path
}
export function mediaStoredUrl(value) {
  return String(value || '').replace(/^\/(?:prod-api|dev-api)(?=\/profile\/)/, '')
}
export function mediaUploadError(error) {
  const status = error.response?.status || error.response?.data?.code || error.code
  if (Number(status) === 401) return '登录已过期。请在新标签页重新登录，再返回这里重试，当前表单会保留。'
  if (Number(status) === 413) return '文件超过上传大小限制，请选择不超过 30MB 的文件。'
  if (error.code === 'ECONNABORTED') return '上传超时，请检查网络后重试。'
  const message = error.response?.data?.msg || error.message
  return message && !message.startsWith('Request failed') && message !== 'Network Error' ? message : '上传失败，请检查网络后重试。'
}
export function validateMedia(file, extensions, maxMB) {
  const extension = String(file.name || '').split('.').pop().toLowerCase()
  if (!extensions.includes(extension)) throw new Error(`请选择 ${extensions.join('/')} 格式的文件。`)
  if (!file.size) throw new Error('文件为空，请重新选择。')
  if (maxMB && file.size > maxMB * 1024 * 1024) throw new Error(`上传文件大小不能超过 ${maxMB}MB。`)
}
// Resolve credentials on each upload; preserve unsaved forms on an expired session.
export async function uploadMedia({file, action='/common/upload', data={}, onProgress, signal}) {
  const token = getToken()
  if (!token) throw Object.assign(new Error('登录已过期'), {code:401})
  const body = new FormData()
  for (const [key,value] of Object.entries(data || {})) body.append(key,value)
  body.append('file',file)
  const response = await axios.post(baseUrl + action, body, {
    headers:{Authorization:'Bearer '+token, 'Content-Type':undefined},
    timeout:120000, signal,
    onUploadProgress:event => onProgress?.({percent:event.total ? Math.min(99,Math.round(event.loaded/event.total*100)) : 0})
  })
  const result = response.data
  if (result?.code !== 200 || !result.fileName) throw Object.assign(new Error(result?.msg || '上传未成功，请重试。'),{code:result?.code})
  return result
}
