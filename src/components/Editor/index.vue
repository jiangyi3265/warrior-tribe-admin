<template>
  <div class="editor-shell">
    <input ref="imageInput" class="editor-media-input" type="file" accept=".png,.jpg,.jpeg" aria-label="选择详情图片" @change="chosen($event,'image')" />
    <input ref="videoInput" class="editor-media-input" type="file" accept=".mp4,video/mp4" aria-label="选择详情视频" @change="chosen($event,'video')" />
    <div v-if="!readOnly" class="editor-media-actions">
      <el-button type="primary" plain icon="Picture" :disabled="!editorReady||uploading" @mousedown.prevent @click="pick('image')">上传本地图片</el-button>
      <el-button type="primary" plain icon="VideoCamera" :disabled="!editorReady||uploading" @mousedown.prevent @click="pick('video')">上传本地视频</el-button>
      <el-button v-if="documents" type="primary" plain icon="Document" :disabled="!editorReady||uploading" @mousedown.prevent @click="pickDocument">上传本地文档</el-button>
      <span class="editor-media-tip">图片支持 PNG/JPG/JPEG，视频支持 MP4，单个文件不超过 {{ fileSize }}MB。</span>
    </div>
    <p v-if="documents&&!readOnly" class="editor-media-tip">先选中正文里的“参赛声明”等文字，再上传对应文档；也可以直接上传并填写红字名称。保存后，用户点击红字即可查看。</p>
    <div class="editor"><quill-editor ref="quillEditorRef" v-model:content="content" contentType="html" :options="options" :style="styles" @ready="ready" @textChange="emitContent" /></div>
    <div v-if="uploading" class="editor-upload-progress" role="status">正在上传{{ kindLabel(uploadingKind) }}，请等待完成后保存。<el-progress :percentage="progress" /></div>
    <div v-else-if="uploadedKind" class="editor-upload-success" role="status">{{ kindLabel(uploadedKind) }}已插入正文，保存后生效。</div>
    <div v-if="error" class="editor-upload-error" role="alert">{{ error }} <el-link v-if="expired" href="/login" target="_blank" rel="noopener" type="primary">打开登录页</el-link></div>
    <el-dialog v-if="documents" v-model="documentDialog" title="添加文档链接" width="min(520px, 94vw)" append-to-body :close-on-click-modal="false" :close-on-press-escape="!uploading" :show-close="!uploading">
      <el-form label-position="top">
        <el-form-item label="红字名称" required><el-input v-model="documentTitle" placeholder="例如：参赛声明" maxlength="80" :disabled="uploading" /></el-form-item>
        <el-form-item label="本地文档" required><input ref="documentInput" class="editor-media-input" type="file" accept=".pdf,.doc,.docx" aria-label="选择须知文档" @change="chooseDocument" /><el-button :disabled="uploading" @click="documentInput.click()">选择本地文件</el-button><span class="document-file-name">{{ documentFile?.name||'尚未选择文件' }}</span></el-form-item>
      </el-form>
      <p class="editor-media-tip">支持 PDF、Word（DOC/DOCX），不超过 {{ fileSize }}MB。建议使用 PDF，手机阅读时排版更稳定。</p>
      <p v-if="documentError" class="editor-upload-error" role="alert">{{ documentError }}</p>
      <el-progress v-if="uploading" :percentage="progress" />
      <template #footer><el-button :disabled="uploading" @click="documentDialog=false">取消</el-button><el-button type="primary" :loading="uploading" :disabled="!documentFile||!documentTitle.trim()" @click="insertDocument">上传并插入</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import {QuillEditor} from '@vueup/vue-quill'
import '@vueup/vue-quill/dist/vue-quill.snow.css'
import './video-format'
import {uploadMedia,validateMedia,mediaUploadError,mediaDisplayUrl,mediaStoredUrl} from '@/utils/media-upload'
const props=defineProps({modelValue:String,height:{type:Number,default:null},minHeight:{type:Number,default:null},readOnly:{type:Boolean,default:false},fileSize:{type:Number,default:30},type:{type:String,default:'url'},documents:{type:Boolean,default:false}})
const emit=defineEmits(['update:modelValue','uploading'])
const quillEditorRef=ref(),imageInput=ref(),videoInput=ref(),content=ref(''),editorReady=ref(false),uploading=ref(false),uploadingKind=ref(''),uploadedKind=ref(''),progress=ref(0),error=ref(''),expired=ref(false)
const documentInput=ref(),documentDialog=ref(false),documentTitle=ref(''),documentFile=shallowRef(),documentError=ref('')
let documentSelection={index:0,length:0}
const kindLabel=kind=>({image:'图片',video:'视频',document:'文档链接'}[kind]||'文件')
const options={theme:'snow',bounds:document.body,debug:'warn',modules:{toolbar:[['bold','italic','underline','strike'],['blockquote','code-block'],[{list:'ordered'},{list:'bullet'}],[{indent:'-1'},{indent:'+1'}],[{size:['small',false,'large','huge']}],[{header:[1,2,3,4,5,6,false]}],[{color:[]},{background:[]}],[{align:[]}],['clean'],['link']]},placeholder:'请输入内容',readOnly:props.readOnly}
const styles=computed(()=>({minHeight:props.minHeight?props.minHeight+'px':undefined,height:props.height?props.height+'px':undefined}))
function mediaHtml(html,display){const box=document.createElement('template');box.innerHTML=html||'<p></p>';box.content.querySelectorAll('img[src],video[src],source[src],a[href]').forEach(node=>{const key=node.tagName==='A'?'href':'src';node.setAttribute(key,display?mediaDisplayUrl(mediaStoredUrl(node.getAttribute(key))):mediaStoredUrl(node.getAttribute(key)))});return box.innerHTML}
let quill,position=0,lastSelection,controller,disposed=false
watch(()=>props.modelValue,value=>{if((value||'')!==mediaHtml(content.value,false)){content.value=mediaHtml(value,true);uploadedKind.value='';lastSelection=undefined}},{immediate:true})
watch(uploading,value=>emit('uploading',value))
function emitContent(){if(quill)emit('update:modelValue',mediaHtml(quill.root.innerHTML,false))}
function pick(kind){if(props.readOnly||uploading.value||!editorReady.value)return;position=quill.getSelection()?.index??lastSelection?.index??Math.max(0,quill.getLength()-1);(kind==='video'?videoInput.value:imageInput.value).click()}
function selectionChanged(range){if(range)lastSelection=range}
function pickDocument(){
  if(props.readOnly||uploading.value||!editorReady.value)return
  const range=quill.getSelection()||lastSelection||{index:Math.max(0,quill.getLength()-1),length:0}
  documentSelection={...range};documentTitle.value=quill.getText(range.index,range.length).trim().slice(0,80)
  documentFile.value=undefined;documentError.value='';documentDialog.value=true
}
function chooseDocument(event){
  const file=event.target.files?.[0];event.target.value=''
  if(!file)return
  documentFile.value=undefined;documentError.value=''
  try{validateMedia(file,['pdf','doc','docx'],props.fileSize);documentFile.value=file;if(!documentTitle.value.trim())documentTitle.value=file.name.replace(/\.[^.]+$/,'').slice(0,80)}catch(reason){documentError.value=reason.message}
}
async function insertDocument(){
  if(uploading.value||props.readOnly||!documentFile.value||!documentTitle.value.trim())return
  uploading.value=true;uploadingKind.value='document';progress.value=0;error.value='';documentError.value='';uploadedKind.value='';quill.enable(false);controller=new AbortController()
  try{
    const result=await uploadMedia({file:documentFile.value,signal:controller.signal,onProgress:event=>{progress.value=event.percent}})
    if(disposed)return
    const index=Math.min(documentSelection.index,Math.max(0,quill.getLength()-1)),length=Math.min(documentSelection.length,Math.max(0,quill.getLength()-1-index)),label=documentTitle.value.trim().replace(/[\r\n]+/g,' ')
    quill.updateContents([{retain:index},{delete:length},{insert:label,attributes:{link:mediaDisplayUrl(mediaStoredUrl(result.fileName)),color:'#e60023'}}],'api')
    quill.setSelection(index+label.length,0,'silent');lastSelection={index:index+label.length,length:0};emitContent();progress.value=100;uploadedKind.value='document';documentDialog.value=false
  }catch(reason){if(!disposed)documentError.value=mediaUploadError(reason)}
  finally{uploading.value=false;if(!disposed)quill.enable(!props.readOnly)}
}
function ready(editor){quill=editor;editor.root.addEventListener('paste',paste,true);editor.on('selection-change',selectionChanged);editorReady.value=true}
async function chosen(event,kind){const file=event.target.files?.[0];event.target.value='';if(file)await insertMedia(file,kind)}
async function insertMedia(file,kind){
  if(uploading.value||props.readOnly)return
  error.value='';expired.value=false;uploadedKind.value=''
  try{validateMedia(file,kind==='video'?['mp4']:['png','jpg','jpeg'],props.fileSize)}catch(reason){error.value=reason.message;return}
  uploading.value=true;uploadingKind.value=kind;progress.value=0;quill.enable(false);controller=new AbortController()
  try{
    let src
    if(props.type==='base64'&&kind==='image')src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})
    else{const result=await uploadMedia({file,signal:controller.signal,onProgress:event=>{progress.value=event.percent}});src=mediaDisplayUrl(result.fileName)}
    if(disposed)return
    const index=Math.min(position,Math.max(0,quill.getLength()-1));quill.insertEmbed(index,kind,src,'api');quill.setSelection(index+1,0,'silent');lastSelection={index:index+1,length:0};emitContent();progress.value=100;uploadedKind.value=kind
  }catch(reason){if(!disposed){expired.value=Number(reason.response?.status||reason.code)===401;error.value=mediaUploadError(reason)}}
  finally{uploading.value=false;if(!disposed)quill.enable(!props.readOnly)}
}
function paste(event){const file=Array.from(event.clipboardData?.items||[]).find(item=>item.type.startsWith('image/'))?.getAsFile();if(file){event.preventDefault();event.stopPropagation();position=quill.getSelection()?.index??Math.max(0,quill.getLength()-1);insertMedia(file,'image')}}
onBeforeUnmount(()=>{disposed=true;controller?.abort();quill?.root?.removeEventListener('paste',paste,true);quill?.off('selection-change',selectionChanged)})
</script>
<style>
.editor-media-input{display:none}.editor-media-tip{font-size:12px;color:var(--el-text-color-secondary);line-height:1.7;margin-top:7px}.editor-upload-error{color:var(--el-color-danger);font-size:13px;line-height:1.7;margin-top:8px}.editor-upload-progress{font-size:13px;margin-top:8px}.ql-editor video.ql-video{display:block;width:100%;max-width:640px;height:auto;aspect-ratio:16/9;margin:12px 0;background:#202428}.ql-editor img{max-width:100%;height:auto}
.document-file-name{margin-left:12px;overflow-wrap:anywhere}.editor-shell .ql-editor a{color:#e60023;text-decoration:underline}
.editor-media-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px}.editor-media-actions>.el-button+.el-button{margin-left:0}.editor-media-actions .editor-media-tip{margin:0}.editor-upload-success{font-size:13px;line-height:1.7;color:var(--el-color-success);margin-top:8px}
.editor-img-uploader {
  display: none;
}
.editor, .ql-toolbar {
  white-space: pre-wrap !important;
  line-height: normal !important;
}
.quill-img {
  display: none;
}
.ql-snow .ql-tooltip[data-mode="link"]::before {
  content: "请输入链接地址:";
}
.ql-snow .ql-tooltip.ql-editing a.ql-action::after {
  border-right: 0px;
  content: "保存";
  padding-right: 0px;
}
.ql-snow .ql-picker.ql-size .ql-picker-label::before,
.ql-snow .ql-picker.ql-size .ql-picker-item::before {
  content: "14px";
}
.ql-snow .ql-picker.ql-size .ql-picker-label[data-value="small"]::before,
.ql-snow .ql-picker.ql-size .ql-picker-item[data-value="small"]::before {
  content: "10px";
}
.ql-snow .ql-picker.ql-size .ql-picker-label[data-value="large"]::before,
.ql-snow .ql-picker.ql-size .ql-picker-item[data-value="large"]::before {
  content: "18px";
}
.ql-snow .ql-picker.ql-size .ql-picker-label[data-value="huge"]::before,
.ql-snow .ql-picker.ql-size .ql-picker-item[data-value="huge"]::before {
  content: "32px";
}
.ql-snow .ql-picker.ql-header .ql-picker-label::before,
.ql-snow .ql-picker.ql-header .ql-picker-item::before {
  content: "文本";
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value="1"]::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value="1"]::before {
  content: "标题1";
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value="2"]::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value="2"]::before {
  content: "标题2";
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value="3"]::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value="3"]::before {
  content: "标题3";
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value="4"]::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value="4"]::before {
  content: "标题4";
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value="5"]::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value="5"]::before {
  content: "标题5";
}
.ql-snow .ql-picker.ql-header .ql-picker-label[data-value="6"]::before,
.ql-snow .ql-picker.ql-header .ql-picker-item[data-value="6"]::before {
  content: "标题6";
}
.ql-snow .ql-picker.ql-font .ql-picker-label::before,
.ql-snow .ql-picker.ql-font .ql-picker-item::before {
  content: "标准字体";
}
.ql-snow .ql-picker.ql-font .ql-picker-label[data-value="serif"]::before,
.ql-snow .ql-picker.ql-font .ql-picker-item[data-value="serif"]::before {
  content: "衬线字体";
}
.ql-snow .ql-picker.ql-font .ql-picker-label[data-value="monospace"]::before,
.ql-snow .ql-picker.ql-font .ql-picker-item[data-value="monospace"]::before {
  content: "等宽字体";
}
</style>
