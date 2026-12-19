<template>
  <div class="component-upload-image">
    <el-upload ref="imageUpload" v-model:file-list="fileList" multiple :disabled="disabled"
      :accept="fileType.map(type=>'.'+type).join(',')" list-type="picture-card"
      :http-request="sendUpload" :before-upload="beforeUpload" :limit="limit"
      :on-success="uploaded" :on-error="failed" :on-exceed="exceeded" :on-remove="changed"
      :on-preview="preview" :class="{hide:fileList.length>=limit}">
      <el-icon class="avatar-uploader-icon"><plus /></el-icon>
    </el-upload>
    <div v-if="showTip&&!disabled" class="el-upload__tip">请上传
      <template v-if="fileSize">大小不超过 <b>{{ fileSize }}MB</b></template>
      <template v-if="fileType.length">格式为 <b>{{ fileType.join('/') }}</b></template> 的文件
    </div>
    <div v-if="error" class="upload-error" role="alert">{{ error }}<el-link v-if="expired" href="/login" target="_blank" rel="noopener" type="primary">打开登录页</el-link></div>
    <el-dialog v-model="dialogVisible" title="图片预览" width="min(800px,94vw)" append-to-body><img :src="dialogImageUrl" style="display:block;max-width:100%;margin:auto" /></el-dialog>
  </div>
</template>
<script setup>
import Sortable from 'sortablejs'
import {uploadMedia,validateMedia,mediaUploadError,mediaDisplayUrl,mediaStoredUrl} from '@/utils/media-upload'
const props=defineProps({modelValue:[String,Object,Array],action:{type:String,default:'/common/upload'},data:Object,limit:{type:Number,default:5},fileSize:{type:Number,default:30},fileType:{type:Array,default:()=>['png','jpg','jpeg']},isShowTip:{type:Boolean,default:true},disabled:{type:Boolean,default:false},drag:{type:Boolean,default:true}})
const emit=defineEmits(['update:modelValue','uploading'])
const imageUpload=ref(),fileList=ref([]),error=ref(''),expired=ref(false),dialogVisible=ref(false),dialogImageUrl=ref('')
const showTip=computed(()=>props.isShowTip&&(props.fileSize||props.fileType.length))
const pending=computed(()=>fileList.value.some(file=>file.status==='uploading'||file.status==='ready'))
watch(pending,value=>emit('uploading',value))
const stored=()=>fileList.value.filter(file=>file.status==='success'&&file.url&&!file.url.startsWith('blob:')).map(file=>mediaStoredUrl(file.url)).join(',')
watch(()=>props.modelValue,value=>{
  const rows=Array.isArray(value)?value:value&&typeof value==='object'?[value]:String(value||'').split(',').filter(Boolean)
  const paths=rows.map(row=>mediaStoredUrl(typeof row==='string'?row:row.url))
  if(paths.join(',')===stored())return
  fileList.value=rows.map((row,index)=>({...(typeof row==='object'?row:{}),name:paths[index],url:mediaDisplayUrl(paths[index]),status:'success'}))
},{immediate:true,deep:true})
function beforeUpload(file){error.value='';expired.value=false;try{validateMedia(file,props.fileType.map(x=>x.toLowerCase()),props.fileSize);return true}catch(e){error.value=e.message;return false}}
function sendUpload(options){return uploadMedia({file:options.file,action:props.action,data:props.data,onProgress:options.onProgress})}
function uploaded(response,file){file.url=mediaDisplayUrl(response.fileName);file.status='success';changed()}
function failed(reason){expired.value=Number(reason.response?.status||reason.code)===401;error.value=mediaUploadError(reason)}
function exceeded(){error.value=`最多上传 ${props.limit} 张图片；如需替换，请先删除旧图片。`}
function changed(){emit('update:modelValue',stored())}
function preview(file){dialogImageUrl.value=file.url;dialogVisible.value=true}
let sortable
onMounted(()=>{if(props.drag&&!props.disabled){const element=imageUpload.value?.$el?.querySelector('.el-upload-list');if(element)sortable=Sortable.create(element,{onEnd:event=>{if(pending.value)return;const [file]=fileList.value.splice(event.oldIndex,1);fileList.value.splice(event.newIndex,0,file);changed()}})}})
onBeforeUnmount(()=>{sortable?.destroy();imageUpload.value?.abort()})
</script>
<style scoped>
.el-upload__tip b{color:var(--el-color-danger)}.upload-error{margin-top:8px;color:var(--el-color-danger);font-size:13px;line-height:1.7}.upload-error .el-link{margin-left:10px}
:deep(.hide .el-upload--picture-card),:deep(.el-upload--picture-card.is-disabled){display:none!important}
</style>