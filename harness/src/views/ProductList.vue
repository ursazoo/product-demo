<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useProductStore } from '@/stores/product'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableEmpty } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Package, ShoppingCart, AlertTriangle, TrendingUp } from 'lucide-vue-next'
import type { Product } from '@/types'
import { Card, CardContent } from '@/components/ui/card'
import { CATEGORIES, PRODUCT_STATUSES, formatPriceRange, totalStock, isLowStock, isSoldOut, PRODUCT_STATUS_LABELS } from '@/types'
import { toast } from 'vue-sonner'
import ProductFormDialog from '@/components/ProductFormDialog.vue'

const router = useRouter()
const store = useProductStore()

const loading = ref(true)
const loadError = ref<string | null>(null)

// ---- 搜索与筛选 ----
const keyword = ref('')
const filterCategory = ref<string>('all')
const filterStatus = ref<string>('all')

/** AND 组合过滤 */
const filteredProducts = computed(() => {
  return store.products.filter((p) => {
    if (keyword.value && !p.name.includes(keyword.value)) return false
    if (filterCategory.value !== 'all' && p.category !== filterCategory.value) return false
    if (filterStatus.value !== 'all' && p.status !== filterStatus.value) return false
    return true
  })
})

/** 库存紧张商品数（基于当前筛选） */
const lowStockCount = computed(() => filteredProducts.value.filter((p) => isLowStock(p)).length)

// ---- 弹窗 ----
const dialogVisible = ref(false)
const editingProduct = ref<Product | null>(null)
const dialogRef = ref<InstanceType<typeof ProductFormDialog> | null>(null)

function openCreateDialog() {
  editingProduct.value = null
  dialogVisible.value = true
}

function openEditDialog(product: Product) {
  editingProduct.value = product
  dialogVisible.value = true
}

function closeDialog() {
  dialogVisible.value = false
  editingProduct.value = null
}

async function handleSave() {
  const dlg = dialogRef.value
  if (!dlg) return

  // 重新校验
  if (!dlg.validate()) return

  const skus = dlg.buildSkusWithIds()
  const input = {
    name: dlg.name,
    category: dlg.category,
    status: dlg.status as Product['status'],
    description: dlg.description,
    skus,
    lowStockThreshold: dlg.lowStockThreshold,
    salesCount: editingProduct.value?.salesCount ?? 0,
  }

  try {
    if (editingProduct.value) {
      await store.editProduct(editingProduct.value.id, input)
      toast.success('保存成功')
    } else {
      await store.addProduct(input)
      toast.success('保存成功')
    }
    closeDialog()
  } catch {
    toast.error('保存失败，请重试')
    // 弹窗保持打开，数据不丢失
  }
}

// ---- 选中 ----
const selectedIds = ref<Set<string>>(new Set())

function isAllSelected(): boolean {
  return filteredProducts.value.length > 0 && filteredProducts.value.every((p) => selectedIds.value.has(p.id))
}

function toggleSelectAll() {
  if (isAllSelected()) {
    selectedIds.value = new Set()
  } else {
    selectedIds.value = new Set(filteredProducts.value.map((p) => p.id))
  }
}

function toggleSelect(id: string) {
  const next = new Set(selectedIds.value)
  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }
  selectedIds.value = next
}

const selectedCount = computed(() => selectedIds.value.size)

// ---- 单个删除 ----
const deleteConfirmProduct = ref<Product | null>(null)

function confirmDelete(product: Product) {
  deleteConfirmProduct.value = product
}

async function executeDelete() {
  const p = deleteConfirmProduct.value
  if (!p) return
  try {
    await store.removeProduct(p.id)
    selectedIds.value = new Set([...selectedIds.value].filter((id) => id !== p.id))
    toast.success('已删除')
  } catch {
    toast.error('删除失败')
  } finally {
    deleteConfirmProduct.value = null
  }
}

// ---- 批量操作 ----
async function batchActivate() {
  if (selectedCount.value === 0) return
  try {
    const n = await store.batchSetActive([...selectedIds.value])
    selectedIds.value = new Set()
    toast.success(`已处理 ${n} 个商品`)
  } catch {
    toast.error('批量操作失败')
  }
}

async function batchDeactivate() {
  if (selectedCount.value === 0) return
  try {
    const n = await store.batchSetInactive([...selectedIds.value])
    selectedIds.value = new Set()
    toast.success(`已处理 ${n} 个商品`)
  } catch {
    toast.error('批量操作失败')
  }
}

const showBatchDeleteConfirm = ref(false)

function confirmBatchDelete() {
  if (selectedCount.value === 0) return
  showBatchDeleteConfirm.value = true
}

async function executeBatchDelete() {
  try {
    const n = await store.batchRemove([...selectedIds.value])
    selectedIds.value = new Set()
    toast.success(`已处理 ${n} 个商品`)
  } catch {
    toast.error('批量删除失败')
  } finally {
    showBatchDeleteConfirm.value = false
  }
}

// ---- 初始化 ----
onMounted(async () => {
  try {
    await store.loadProducts()
  } catch {
    loadError.value = '加载商品列表失败，请刷新重试'
    toast.error('加载商品列表失败')
  } finally {
    loading.value = false
  }
})

/** 跳转详情 */
function goDetail(product: Product) {
  router.push(`/products/${product.id}`)
}
</script>

<template>
  <div class="p-6">
    <h1 class="text-2xl font-semibold tracking-tight">商品列表</h1>

    <!-- 数据概览统计卡 -->
    <div class="mt-6 grid grid-cols-4 gap-4">
      <Card>
        <CardContent class="flex items-center gap-3 p-4">
          <div class="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Package class="size-5" />
          </div>
          <div>
            <p class="text-2xl font-bold">{{ store.totalCount }}</p>
            <p class="text-xs text-muted-foreground">商品总数</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="flex items-center gap-3 p-4">
          <div class="flex size-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
            <ShoppingCart class="size-5" />
          </div>
          <div>
            <p class="text-2xl font-bold">{{ store.activeCount }}</p>
            <p class="text-xs text-muted-foreground">在售商品</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="flex items-center gap-3 p-4">
          <div class="flex size-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
            <AlertTriangle class="size-5" />
          </div>
          <div>
            <p class="text-2xl font-bold">{{ store.lowStockCount }}</p>
            <p class="text-xs text-muted-foreground">库存紧张</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="flex items-center gap-3 p-4">
          <div class="flex size-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
            <TrendingUp class="size-5" />
          </div>
          <div>
            <p class="text-2xl font-bold">{{ store.totalSales }}</p>
            <p class="text-xs text-muted-foreground">总销量</p>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- 库存预警提示 -->
    <div v-if="!loading && lowStockCount > 0" class="mt-4 rounded-md border border-orange-200 bg-orange-50 p-3 text-sm text-orange-700">
      ⚠️ 当前 <strong>{{ lowStockCount }}</strong> 个商品库存紧张
    </div>

    <!-- 工具栏 -->
    <div class="mt-4 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 flex-1">
        <div class="relative w-56">
          <Search class="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input v-model="keyword" class="pl-8" placeholder="搜索商品名..." />
        </div>
        <Select v-model="filterCategory">
          <SelectTrigger class="w-36">
            <SelectValue placeholder="全部分类" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">全部分类</SelectItem>
              <SelectItem v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select v-model="filterStatus">
          <SelectTrigger class="w-32">
            <SelectValue placeholder="全部状态" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">全部状态</SelectItem>
              <SelectItem v-for="s in PRODUCT_STATUSES" :key="s" :value="s">{{ PRODUCT_STATUS_LABELS[s] }}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <!-- 批量操作区 -->
      <div v-if="selectedCount > 0" class="flex items-center gap-2">
        <span class="text-sm text-muted-foreground">已选 {{ selectedCount }} 个</span>
        <Button variant="outline" size="sm" @click="batchActivate">批量上架</Button>
        <Button variant="outline" size="sm" @click="batchDeactivate">批量下架</Button>
        <Button variant="outline" size="sm" @click="confirmBatchDelete">批量删除</Button>
      </div>

      <Button v-else @click="openCreateDialog">+ 新建商品</Button>
    </div>

    <!-- 表格区域 -->
    <div class="mt-4 rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead class="w-10">
              <input type="checkbox" class="size-4" :checked="isAllSelected()" @change="toggleSelectAll" />
            </TableHead>
            <TableHead>商品名</TableHead>
            <TableHead>分类</TableHead>
            <TableHead>状态</TableHead>
            <TableHead>总库存</TableHead>
            <TableHead>价格区间</TableHead>
            <TableHead>销量</TableHead>
            <TableHead class="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>

        <!-- 加载骨架屏 -->
        <TableBody v-if="loading">
          <TableRow v-for="i in 5" :key="i">
            <TableCell v-for="j in 8" :key="j">
              <Skeleton class="h-4 w-full" />
            </TableCell>
          </TableRow>
        </TableBody>

        <!-- 加载错误 -->
        <TableBody v-else-if="loadError">
          <TableEmpty :colspan="8">
            <p class="text-destructive">{{ loadError }}</p>
          </TableEmpty>
        </TableBody>

        <!-- 空态 -->
        <TableBody v-else-if="filteredProducts.length === 0">
          <TableEmpty :colspan="8">
            <p class="text-muted-foreground">
              {{ store.products.length === 0 ? '暂无商品' : '没有匹配的商品' }}
            </p>
          </TableEmpty>
        </TableBody>

        <!-- 数据行 -->
        <TableBody v-else>
          <TableRow v-for="product in filteredProducts" :key="product.id">
            <TableCell>
              <input type="checkbox" class="size-4" :checked="selectedIds.has(product.id)" @change="toggleSelect(product.id)" />
            </TableCell>
            <TableCell>
              <button class="text-left font-medium hover:underline" @click="goDetail(product)">
                {{ product.name }}
              </button>
            </TableCell>
            <TableCell>{{ product.category }}</TableCell>
            <TableCell>
              <Badge
                :class="{
                  'bg-green-100 text-green-700 border-green-200': product.status === 'active',
                  'bg-gray-100 text-gray-600 border-gray-200': product.status === 'inactive',
                  'bg-yellow-50 text-yellow-700 border-yellow-200': product.status === 'draft',
                }"
              >
                {{ PRODUCT_STATUS_LABELS[product.status] }}
              </Badge>
            </TableCell>
            <TableCell>
              <div class="flex items-center gap-1.5">
                <span :class="{ 'font-semibold text-red-600': isLowStock(product) || isSoldOut(product) }">
                  {{ totalStock(product.skus) }}
                </span>
                <Badge v-if="isSoldOut(product)" variant="destructive" class="text-[10px] px-1.5">售罄</Badge>
                <Badge v-else-if="isLowStock(product)" class="text-[10px] px-1.5 bg-red-100 text-red-600 border-red-200">库存紧张</Badge>
              </div>
            </TableCell>
            <TableCell>{{ formatPriceRange(product.skus) }}</TableCell>
            <TableCell>{{ product.salesCount }}</TableCell>
            <TableCell class="text-right">
              <Button variant="outline" size="sm" class="mr-1" @click="openEditDialog(product)">编辑</Button>
              <Button variant="outline" size="sm" @click="confirmDelete(product)">删除</Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- 新建/编辑弹窗 -->
    <ProductFormDialog
      v-if="dialogVisible"
      ref="dialogRef"
      :product="editingProduct"
      @close="closeDialog"
      @submit="handleSave"
    />

    <!-- 单个删除确认弹窗 -->
    <Teleport to="body">
      <div v-if="deleteConfirmProduct" class="fixed inset-0 z-50 flex items-center justify-center">
        <div class="fixed inset-0 bg-black/50" @click="deleteConfirmProduct = null" />
        <div class="relative z-10 w-full max-w-sm rounded-lg border bg-background p-6 shadow-lg">
          <h3 class="text-lg font-semibold">确认删除</h3>
          <p class="mt-2 text-sm text-muted-foreground">
            确定删除「{{ deleteConfirmProduct.name }}」吗？删除后可在详情页查看。
          </p>
          <div class="mt-6 flex justify-end gap-3">
            <Button variant="outline" @click="deleteConfirmProduct = null">取消</Button>
            <Button variant="destructive" @click="executeDelete">确定删除</Button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 批量删除确认弹窗 -->
    <Teleport to="body">
      <div v-if="showBatchDeleteConfirm" class="fixed inset-0 z-50 flex items-center justify-center">
        <div class="fixed inset-0 bg-black/50" @click="showBatchDeleteConfirm = false" />
        <div class="relative z-10 w-full max-w-sm rounded-lg border bg-background p-6 shadow-lg">
          <h3 class="text-lg font-semibold">确认批量删除</h3>
          <p class="mt-2 text-sm text-muted-foreground">
            确定删除已选的 {{ selectedCount }} 个商品吗？
          </p>
          <div class="mt-6 flex justify-end gap-3">
            <Button variant="outline" @click="showBatchDeleteConfirm = false">取消</Button>
            <Button variant="destructive" @click="executeBatchDelete">确定删除</Button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
