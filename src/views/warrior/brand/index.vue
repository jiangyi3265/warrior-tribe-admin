<template>
   <div class="app-container">
      <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
         <el-form-item label="品牌名称" prop="brandName">
            <el-input v-model="queryParams.brandName" placeholder="请输入品牌名称" clearable style="width: 180px" @keyup.enter="handleQuery" />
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
            <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['warrior:brand:add']">新增</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['warrior:brand:edit']">修改</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['warrior:brand:remove']">删除</el-button>
         </el-col>
         <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['warrior:brand:list']">导出</el-button>
         </el-col>
         <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
      </el-row>

      <el-table v-loading="loading" :data="brandList" @selection-change="handleSelectionChange">
         <el-table-column type="selection" width="55" align="center" />
         <el-table-column label="ID" align="center" prop="brandId" width="70" />
         <el-table-column label="品牌名称" align="center" prop="brandName" min-width="140" />
         <el-table-column label="头图" align="center" prop="banner" width="90">
            <template #default="scope">
               <image-preview :src="scope.row.banner" :width="50" :height="50" />
            </template>
         </el-table-column>
         <el-table-column label="简介" align="center" prop="intro" min-width="240" :show-overflow-tooltip="true" />
         <el-table-column label="排序" align="center" prop="sortNo" width="70" />
         <el-table-column label="状态" align="center" prop="status" width="90">
            <template #default="scope">
               <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
            </template>
         </el-table-column>
         <el-table-column label="操作" align="center" width="160" class-name="small-padding fixed-width">
            <template #default="scope">
               <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['warrior:brand:edit']">修改</el-button>
               <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['warrior:brand:remove']">删除</el-button>
            </template>
         </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
         v-model:limit="queryParams.pageSize" @pagination="getList" />

      <el-dialog :title="title" v-model="open" width="700px" append-to-body>
         <el-form ref="brandRef" :model="form" :rules="rules" label-width="100px">
            <el-row :gutter="20">
            <el-col :span="12">
               <el-form-item label="品牌名称" prop="brandName">
                  <el-input v-model="form.brandName" placeholder="请输入品牌名称" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="显示顺序" prop="sortNo">
                  <el-input-number v-model="form.sortNo" :min="0" :precision="0" controls-position="right" style="width: 100%" />
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="品牌头图" prop="banner">
                  <image-upload v-model="form.banner" :limit="1" />
               </el-form-item>
            </el-col>
            <el-col :span="24">
               <el-form-item label="品牌简介" prop="intro">
                  <el-input v-model="form.intro" type="textarea" :rows="3" placeholder="请输入品牌简介" />
               </el-form-item>
            </el-col>
            <el-col :span="12">
               <el-form-item label="状态" prop="status">
                  <el-radio-group v-model="form.status">
                     <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
                  </el-radio-group>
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

<script setup name="WtBrand">
import { listWtBrand, getWtBrand, addWtBrand, updateWtBrand, delWtBrand } from "@/api/warrior/brand"

const { proxy } = getCurrentInstance()

const { sys_normal_disable } = proxy.useDict("sys_normal_disable")

const brandList = ref([])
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
      brandName: null,
      status: null
   },
   rules: {
      brandName: [{ required: true, message: "品牌名称不能为空", trigger: "blur" }]
   }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询赛事品牌列表 */
function getList() {
   loading.value = true
   listWtBrand(queryParams.value).then(response => {
      brandList.value = response.rows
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
   form.value = { brandName: "", sortNo: 0, banner: "", intro: "", status: "0" }
   proxy.resetForm("brandRef")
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
   ids.value = selection.map(item => item.brandId)
   single.value = selection.length != 1
   multiple.value = !selection.length
}

/** 新增按钮操作 */
function handleAdd() {
   reset()
   open.value = true
   title.value = "新增赛事品牌"
}

/** 修改按钮操作 */
function handleUpdate(row) {
   reset()
   const brandId = row.brandId || ids.value[0]
   getWtBrand(brandId).then(response => {
      form.value = response.data
      open.value = true
      title.value = "修改赛事品牌"
   })
}

/** 提交按钮 */
function submitForm() {
   proxy.$refs["brandRef"].validate(valid => {
      if (valid) {
         if (form.value.brandId != null) {
            updateWtBrand(form.value).then(response => {
               proxy.$modal.msgSuccess("修改成功")
               open.value = false
               getList()
            })
         } else {
            addWtBrand(form.value).then(response => {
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
   const brandIds = row.brandId || ids.value
   proxy.$modal.confirm('确认删除选中的赛事品牌数据吗？').then(function () {
      return delWtBrand(brandIds)
   }).then(() => {
      getList()
      proxy.$modal.msgSuccess("删除成功")
   }).catch(() => { })
}

/** 导出按钮操作 */
function handleExport() {
   proxy.download('warrior/brand/export', {
      ...queryParams.value
   }, `brand_${new Date().getTime()}.xlsx`)
}

getList()
</script>
