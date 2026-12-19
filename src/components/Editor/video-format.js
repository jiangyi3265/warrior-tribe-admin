import {Quill} from '@vueup/vue-quill'
const BlockEmbed=Quill.import('blots/block/embed')
class LocalVideo extends BlockEmbed {
  static blotName='video'
  static tagName='VIDEO'
  static className='ql-video'
  static create(value){
    const node=super.create()
    const src=String(value||'').trim()
    if (/^(https?:\/\/|\/(?!\/))/i.test(src)) node.setAttribute('src',src)
    node.setAttribute('controls','controls');node.setAttribute('playsinline','playsinline');node.setAttribute('preload','metadata')
    return node
  }
  static value(node){return node.getAttribute('src')||''}
  html(){return this.domNode.outerHTML}
}
Quill.register(LocalVideo,true)
