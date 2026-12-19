<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="商品名称" prop="productName">
            <el-input v-model="queryParams.productName" placeholder="请输入商品名称" clearable style="width: 180px" @keyup.enter="handleQuery" />
         </el-form-item>
         <el-form-item label="分类" prop="categoryId">
            <el-select v-model="queryParams.categoryId" placeholder="请选择分类" clearable style="width: 180px">
               <el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
         </el-form-item>
         <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 180px">
               <el-option v-for="dict in wt_product_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
         </el-form-item>
         <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
         </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
         <el-col :span="1.5">
            <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['warrior:product:add']">新增</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['warrior:product:edit']">修改</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['warrior:product:remove']">删除</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:product:export']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="productList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="ID" align="center" prop="productId" width="70" />
         <el-table-column label="商品名称" align="center" prop="productName" min-width="200" :show-overflow-tooltip="true" />
         <el-table-column label="分类" align="center" prop="categoryName" width="120" />
         <el-table-column label="标签" align="center" prop="tag" width="100" />
         <el-table-column label="售价" align="center" prop="price" width="100">
            <template #default="scope">
               <span>￥{{ Number(scope.row.params?.skuPrice ?? scope.row.price ?? 0).toFixed(2) }}</span>
            </template>
         </el-table-column>
         <el-table-column label="库存" align="center" width="105"><template #default="{row}">{{ row.params?.skuStock ?? row.stock }}<br /><small v-if="row.params?.skuRequired" style="color:#909399">规格合计</small></template></el-table-column>
         <el-table-column label="销量" align="center" prop="sales" width="80" />
         <el-table-column label="排序" align="center" prop="sortNo" width="70" />
         <el-table-column label="状态" align="center" prop="status" width="90">
            <template #default="scope">
               <dict-tag :options="wt_product_status" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="220" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['warrior:product:edit']">修改</el-button>
               <el-button link type="primary" @click="skuEditor.show(scope.row)" v-hasPermi="['warrior:product:edit']">规格</el-button><el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:product:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog :title="title" v-model="open" width="860px" append-to-body>
         <el-form ref="productRef" :model="form" :rules="rules" label-width="100px">
            <el-row :gutter="20">
            <el-col :span="24">
               <el-form-item label="商品名称" prop="productName">
                  <el-input v-model="form.productName" placeholder="请输入商品名称" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="商品分类" prop="categoryId">
                  <el-select v-model="form.categoryId" placeholder="请选择商品分类" style="width: 100%">
                     <el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
                  </el-select>
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="标签" prop="tag">
                  <el-input v-model="form.tag" placeholder="请输入标签" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="售价" prop="price">
                  <el-input-number v-model="form.price" :min="0" :precision="2" :step="10" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="市场价" prop="marketPrice">
                  <el-input-number v-model="form.marketPrice" :min="0" :precision="2" :step="10" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="基础库存" prop="stock">
                  <el-input-number v-model="form.stock" :min="0" :precision="0" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="显示顺序" prop="sortNo">
                  <el-input-number v-model="form.sortNo" :min="0" :precision="0" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="占位底色" prop="tone">
                  <el-input v-model="form.tone" placeholder="请输入占位底色" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="状态" prop="status">
                  <el-radio-group v-model="form.status">
                     <el-radio v-for="dict in wt_product_status" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
                  </el-radio-group>
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="封面图" prop="cover">
                  <image-upload v-model="form.cover" :limit="1" />
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="商品相册"><image-upload v-model="form.gallery" :limit="10" /></el-form-item><el-form-item label="规格名称"><el-input v-model="form.skuLabel1" maxlength="30" placeholder="如：颜色" style="width:180px;margin-right:12px" /><el-input v-model="form.skuLabel2" maxlength="30" placeholder="如：尺码" style="width:180px" /></el-form-item><el-form-item label="商品简介" prop="description">
                  <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入商品简介" />
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="商品详情" prop="detail">
                  <editor v-model="form.detail" :min-height="192" />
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

      <SkuEditor ref="skuEditor" @saved="getList" />
   </div>
</template>

<script setup name="WtProduct">
import SkuEditor from './SkuEditor.vue'
const skuEditor=ref(null)
import { listWtProduct, getWtProduct, addWtProduct, updateWtProduct, delWtProduct } from "@/api/warrior/product"
import { allWtProductCategory } from "@/api/warrior/productCategory"

const { proxy } = getCurrentInstance()

const { wt_product_status } = proxy.useDict("wt_product_status")

const productList = ref([])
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
      productName: null,
      categoryId: null,
      status: null
   },
   rules: {
      productName: [{ required: true, message: "商品名称不能为空", trigger: "blur" }],
      categoryId: [{ required: true, message: "商品分类不能为空", trigger: "change" }],
      price: [{ required: true, message: "售价不能为空", trigger: "blur" }]
   }
})

const { queryParams, form, rules } = toRefs(data)

const categoryOptions = ref([])
function loadCategories() {
   allWtProductCategory({ status: "0" }).then(res => {
      categoryOptions.value = (res.data || []).map(item => ({ value: item.categoryId, label: item.categoryName }))
   })
}
loadCategories()

/** 查询商品列表 */
function getList() {
   loading.value = true
   listWtProduct(queryParams.value).then(response => {
      productList.value = response.rows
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
   form.value = { productName: "", categoryId: null, tag: "", price: 0, marketPrice: 0, stock: 0, sortNo: 0, tone: "#20242b", status: "0", cover: "", gallery: "", skuLabel1:"颜色",skuLabel2:"尺码",description: "", detail: "" }
   proxy.resetForm("productRef")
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
   ids.value = selection.map(item => item.productId)
   single.value = selection.length != 1
   multiple.value = !selection.length
}

/** 新增按钮操作 */
function handleAdd() {
   reset()
   open.value = true
   title.value = "新增商品"
}

/** 修改按钮操作 */
function handleUpdate(row) {
   reset()
   const productId = row.productId || ids.value[0]
   getWtProduct(productId).then(response => {
      form.value = response.data
      // 记下打开弹窗时的库存。提交时后端按「新值 - 这个值」的差额去调整，
      // 而不是绝对赋值——否则运营没碰库存框，也会把这期间卖掉的那件补回来。
      form.value.originalStock = response.data.stock
      open.value = true
      title.value = "修改商品"
   })
}

/** 提交按钮 */
function submitForm() {
   proxy.$refs["productRef"].validate(valid => {
      if (valid) {
         if (form.value.productId != null) {
            updateWtProduct(form.value).then(response => {
               proxy.$modal.msgSuccess("修改成功")
               open.value = false
               getList()
            })
         } else {
            addWtProduct(form.value).then(response => {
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
   const productIds = row.productId || ids.value
   proxy.$modal.confirm('确认删除选中的商品数据吗？').then(function () {
      return delWtProduct(productIds)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

/** 导出按钮操作 */
function handleExport() {
   proxy.download('warrior/product/export', {
      ...queryParams.value
   }, `product_${new Date().getTime()}.xlsx`)
}

getList()
</script>
