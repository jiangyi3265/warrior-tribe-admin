<template>
  <el-image
    :src="`${realSrc}`"
    fit="cover"
    :style="`width:${realWidth};height:${realHeight};`"
    :preview-src-list="realSrcList"
    preview-teleported
  >
    <template #error>
      <div class="image-slot">
        <el-icon><picture-filled /></el-icon>
      </div>
    </template>
  </el-image>
</template>

<script setup>
import { isExternal } from "@/utils/validate"

// 初始化数据里沿用了小程序包内的 /static/content/* 路径。后台不能把这类
// 路径拼到后端 API 上，否则既无法预览，也会在控制台产生 401。构建时把
// 同一仓库里的内容素材打进后台产物，数据库中的相对路径仍可保持不变。
const bundledContentAssets = import.meta.glob("../../../../勇士部落/static/content/*", {
  eager: true,
  import: "default",
  query: "?url"
})
const contentAssetMap = Object.fromEntries(
  Object.entries(bundledContentAssets).map(([path, url]) => [
    `/static/content/${path.split(/[\\/]/).pop()}`,
    url
  ])
)

const props = defineProps({
  src: {
    type: String,
    default: ""
  },
  width: {
    type: [Number, String],
    default: ""
  },
  height: {
    type: [Number, String],
    default: ""
  }
})

const realSrc = computed(() => {
  if (!props.src) {
    return
  }
  let real_src = props.src.split(",")[0]
  return resolveSrc(real_src)
})

const realSrcList = computed(() => {
  if (!props.src) {
    return
  }
  let real_src_list = props.src.split(",")
  return real_src_list.map(resolveSrc)
})

function resolveSrc(src) {
  const normalized = src.trim()
  if (isExternal(normalized)) return normalized
  if (contentAssetMap[normalized]) return contentAssetMap[normalized]
  return import.meta.env.VITE_APP_BASE_API + normalized
}

const realWidth = computed(() =>
  typeof props.width == "string" ? props.width : `${props.width}px`
)

const realHeight = computed(() =>
  typeof props.height == "string" ? props.height : `${props.height}px`
)
</script>

<style lang="scss" scoped>
.el-image {
  border-radius: 5px;
  background-color: #ebeef5;
  box-shadow: 0 0 5px 1px #ccc;
  :deep(.el-image__inner) {
    transition: all 0.3s;
    cursor: pointer;
    &:hover {
      transform: scale(1.2);
    }
  }
  :deep(.image-slot) {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    color: #909399;
    font-size: 30px;
  }
}
</style>
