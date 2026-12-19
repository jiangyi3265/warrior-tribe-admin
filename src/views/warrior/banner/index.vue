<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="标题" prop="title">
            <el-input v-model="queryParams.title" placeholder="请输入标题" clearable style="width: 180px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="类型" prop="bannerType">
            <el-select v-model="queryParams.bannerType" placeholder="请选择类型" clearable style="width: 180px">
               <el-option v-for="dict in wt_banner_type" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 180px">
               <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
         </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['warrior:banner:add']">新增</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['warrior:banner:edit']">修改</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['warrior:banner:remove']">删除</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:banner:list']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="bannerList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="ID" align="center" prop="bannerId" width="70" />
         <el-table-column label="标题" align="center" prop="title" min-width="180" :show-overflow-tooltip="true" />
         <el-table-column label="类型" align="center" prop="bannerType" width="90">
            <template #default="scope">
               <dict-tag :options="wt_banner_type" :value="scope.row.bannerType" />
            </template>
         </el-table-column>
         <el-table-column label="图片" align="center" prop="image" width="90">
            <template #default="scope">
               <image-preview :src="scope.row.image" :width="50" :height="50" />
            </template>
         </el-table-column>
         <el-table-column label="跳转" align="center" prop="linkType" width="90">
            <template #default="scope">
               <dict-tag :options="wt_link_type" :value="scope.row.linkType" />
            </template>
         </el-table-column>
         <el-table-column label="跳转目标" align="center" prop="linkValue" width="100" />
         <el-table-column label="按钮" align="center" prop="showButton" width="80">
            <template #default="scope">
               <el-tag :type="scope.row.showButton === '1' ? 'success' : 'info'">{{ scope.row.showButton === '1' ? '显示' : '隐藏' }}</el-tag>
            </template>
         </el-table-column>
         <el-table-column label="排序" align="center" prop="sortNo" width="70" />
         <el-table-column label="状态" align="center" prop="status" width="90">
            <template #default="scope">
               <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="160" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['warrior:banner:edit']">修改</el-button>
               <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:banner:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog :title="title" v-model="open" width="700px" append-to-body>
         <el-form ref="bannerRef" :model="form" :rules="rules" label-width="100px">
            <el-row :gutter="20">
            <el-col :span="12">
               <el-form-item label="标题" prop="title">
                  <el-input v-model="form.title" placeholder="请输入标题" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="类型" prop="bannerType">
                  <el-select v-model="form.bannerType" placeholder="请选择类型" style="width: 100%">
                     <el-option v-for="dict in wt_banner_type" :key="dict.value" :label="dict.label" :value="dict.value" />
                  </el-select>
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="图片" prop="image">
                  <image-upload v-model="form.image" :limit="1" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="跳转类型" prop="linkType">
                  <el-select v-model="form.linkType" placeholder="请选择跳转类型" style="width: 100%">
                     <el-option v-for="dict in wt_link_type" :key="dict.value" :label="dict.label" :value="dict.value" />
                  </el-select>
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="跳转目标" prop="linkValue">
                  <el-input v-model="form.linkValue" :placeholder="form.linkType === 'category' ? '商品分类名称（与商品分类管理一致）' : '请输入赛事、活动或商品 ID'" />
               </el-form-item>
            </el-col>
            <el-col v-if="form.bannerType==='shop_module'" :span="24"><el-form-item label="专题商品"><el-select v-model="selectedProductIds" multiple filterable :multiple-limit="50" placeholder="选择本专题展示的商品" style="width:100%"><el-option v-for="item in productOptions" :key="item.productId" :label="item.productName" :value="String(item.productId)" /></el-select></el-form-item></el-col>
            <el-col :span="12">
               <el-form-item label="显示按钮" prop="showButton">
                  <el-radio-group v-model="form.showButton">
                     <el-radio v-for="dict in wt_yes_no" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
                  </el-radio-group>
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="显示顺序" prop="sortNo">
                  <el-input-number v-model="form.sortNo" :min="0" :precision="0" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="状态" prop="status">
                  <el-radio-group v-model="form.status">
                     <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
                  </el-radio-group>
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="备注" prop="remark">
                  <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入备注" />
               </el-form-item>
            </el-col>
            </el-row>
         </el-form>
         <template #footer>
            <div class="dialog-footer">
               <el-button type="primary" @click="submitForm">确 定</el-button>
               <el-button @click="cancel">取 消</el-button>
            </div>
         </template>
      </el-dialog>

   </div>
</template>

<script setup name="WtBanner">
import { listWtBanner, getWtBanner, addWtBanner, updateWtBanner, delWtBanner } from "@/api/warrior/banner"
import { listWtProduct } from "@/api/warrior/product"

const { proxy } = getCurrentInstance()

const { wt_banner_type, wt_link_type, sys_normal_disable, wt_yes_no } = proxy.useDict("wt_banner_type", "wt_link_type", "sys_normal_disable", "wt_yes_no")

const bannerList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref("")

const data = reactive({
   form: {},
   queryParams: {
      pageNum: 1,
      pageSize: 10,
      title: null,
      bannerType: null,
      status: null
   },
   rules: {
      title: [{ required: true, message: "标题不能为空", trigger: "blur" }],
      bannerType: [{ required: true, message: "类型不能为空", trigger: "change" }],
      image: [{ required: true, message: "图片不能为空", trigger: "blur" }]
   }
})

const { queryParams, form, rules } = toRefs(data)
const productOptions=ref([])
const selectedProductIds=computed({get:()=>String(form.value.productIds||'').split(',').filter(Boolean),set:value=>{form.value.productIds=value.join(',')}})
listWtProduct({pageNum:1,pageSize:500,status:'0'}).then(res=>{productOptions.value=res.rows||[]})

/** 查询页面内容列表 */
function getList() {
   loading.value = true
   listWtBanner(queryParams.value).then(response => {
      bannerList.value = response.rows
      total.value = response.total
   }).catch(() => {}).finally(() => { loading.value = false })
}

/** 取消按钮 */
function cancel() {
   open.value = false
   reset()
}

/** 表单重置 */
function reset() {
   form.value = { title: "", bannerType: "banner", image: "", linkType: "match", linkValue: "", showButton: "1", sortNo: 0, status: "0", remark: "" }
   proxy.resetForm("bannerRef")
}

/** 搜索按钮操作 */
function handleQuery() {
   queryParams.value.pageNum = 1
   getList()
}

/** 重置按钮操作 */
function resetQuery() {
   proxy.resetForm("queryRef")
   handleQuery()
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
   ids.value = selection.map(item => item.bannerId)
   single.value = selection.length != 1
   multiple.value = !selection.length
}

/** 新增按钮操作 */
function handleAdd() {
   reset()
   open.value = true
   title.value = "新增页面内容"
}

/** 修改按钮操作 */
function handleUpdate(row) {
   reset()
   const bannerId = row.bannerId || ids.value[0]
   getWtBanner(bannerId).then(response => {
      form.value = response.data
      open.value = true
      title.value = "修改页面内容"
   })
}

/** 提交按钮 */
function submitForm() {
   proxy.$refs["bannerRef"].validate(valid => {
      if (valid) {
         if (form.value.bannerId != null) {
            updateWtBanner(form.value).then(response => {
               proxy.$modal.msgSuccess("修改成功")
               open.value = false
               getList()
            })
         } else {
            addWtBanner(form.value).then(response => {
               proxy.$modal.msgSuccess("新增成功")
               open.value = false
               getList()
            })
         }
      }
   })
}

/** 删除按钮操作 */
function handleDelete(row) {
   const bannerIds = row.bannerId || ids.value
   proxy.$modal.confirm('确认删除选中的页面内容数据吗？').then(function () {
      return delWtBanner(bannerIds)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

/** 导出按钮操作 */
function handleExport() {
   proxy.download('warrior/banner/export', {
      ...queryParams.value
   }, `banner_${new Date().getTime()}.xlsx`)
}

getList()
</script>
