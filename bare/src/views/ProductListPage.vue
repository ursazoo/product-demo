<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { Plus, Search, Trash2, Pencil, Eye } from 'lucide-vue-next'
import { useProductStore } from '@/stores/product'
import type { Product } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import ProductFormDialog from '@/components/ProductFormDialog.vue'

const router = useRouter()
const store = useProductStore()

// --- 搜索与筛选 ---
const searchKeyword = ref('')
const filterCategory = ref<string>('all')
const filterStatus = ref<string>('all')

const categories: { label: string; value: string }[] = [
  { label: '全部分类', value: 'all' },
  { label: '电子产品', value: '电子产品' },
  { label: '服装', value: '服装' },
  { label: '食品', value: '食品' },
  { label: '图书', value: '图书' },
  { label: '其他', value: '其他' },
]

const statusOptions: { label: string; value: string }[] = [
  { label: '全部状态', value: 'all' },
  { label: '在售', value: 'active' },
  { label: '下架', value: 'inactive' },
  { label: '草稿', value: 'draft' },
]

/** 过滤后的商品列表（AND 组合，不含已删除） */
const filteredProducts = computed(() => {
  let list = store.activeProducts

  if (searchKeyword.value.trim()) {
    const kw = searchKeyword.value.trim().toLowerCase()
    list = list.filter((p) => p.name.toLowerCase().includes(kw))
  }
  if (filterCategory.value !== 'all') {
    list = list.filter((p) => p.category === filterCategory.value)
  }
  if (filterStatus.value !== 'all') {
    list = list.filter((p) => p.status === filterStatus.value)
  }

  return list
})

// --- 选择 ---
const selectedIds = ref<Set<string>>(new Set())
const allSelected = computed({
  get: () =>
    filteredProducts.value.length > 0 &&
    filteredProducts.value.every((p) => selectedIds.value.has(p.id)),
  set: (val: boolean) => {
    if (val) {
      filteredProducts.value.forEach((p) => selectedIds.value.add(p.id))
    } else {
      filteredProducts.value.forEach((p) => selectedIds.value.delete(p.id))
    }
    selectedIds.value = new Set(selectedIds.value)
  },
})

function toggleSelect(id: string) {
  const next = new Set(selectedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selectedIds.value = next
}

// --- 派生字段 ---
function totalStock(p: Product): number {
  return p.skus.reduce((s, sku) => s + sku.stock, 0)
}
function priceRange(p: Product): string {
  const prices = p.skus.map((s) => s.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  return min === max ? `¥${min}` : `¥${min} ~ ¥${max}`
}
function isSoldOut(p: Product): boolean {
  return totalStock(p) === 0
}
function isLowStock(p: Product): boolean {
  return !isSoldOut(p) && totalStock(p) <= p.lowStockThreshold
}

// --- 统计卡 ---
const stats = computed(() => {
  const list = store.activeProducts
  const lowStockCount = list.filter((p) => isLowStock(p)).length
  const activeCount = list.filter((p) => p.status === 'active').length
  const totalSales = list.reduce(
    (s, p) => s + (p.status !== 'draft' ? p.salesCount : 0),
    0,
  )
  return {
    total: list.length,
    activeCount,
    lowStockCount,
    totalSales,
  }
})

// --- 删除 ---
const deleteTarget = ref<Product | null>(null)

async function confirmDelete() {
  if (!deleteTarget.value) return
  await store.remove(deleteTarget.value.id)
  deleteTarget.value = null
  toast.success('已删除')
}

// --- 批量操作 ---
async function batchAction(action: 'active' | 'inactive' | 'delete') {
  const ids = Array.from(selectedIds.value)
  if (ids.length === 0) return

  if (action === 'delete') {
    if (!confirm(`确定删除选中的 ${ids.length} 个商品吗？`)) return
    await store.batchRemove(ids)
    toast.success(`已处理 ${ids.length} 个商品`)
  } else {
    await store.batchStatus(ids, action)
    toast.success(`已处理 ${ids.length} 个商品`)
  }
  selectedIds.value = new Set()
}

// --- 弹窗 ---
const dialogOpen = ref(false)
const editingProduct = ref<Product | null>(null)

function openCreate() {
  editingProduct.value = null
  dialogOpen.value = true
}
function openEdit(p: Product) {
  editingProduct.value = p
  dialogOpen.value = true
}
async function onFormSaved() {
  dialogOpen.value = false
  editingProduct.value = null
}

async function viewDetail(id: string) {
  router.push(`/products/${id}`)
}

// --- 生命周期 ---
onMounted(() => {
  store.load()
})
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6 p-6">
    <!-- 页面标题 -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">商品管理</h1>
        <p class="mt-1 text-sm text-muted-foreground">管理所有在售、下架及草稿商品</p>
      </div>
    </div>

    <!-- ===== 统计卡 ===== -->
    <div class="grid grid-cols-4 gap-4">
      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">商品总数</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ stats.total }}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">在售商品</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold text-green-600">{{ stats.activeCount }}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">库存紧张</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold" :class="stats.lowStockCount > 0 ? 'text-red-600' : ''">
            {{ stats.lowStockCount }}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">总销量</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ stats.totalSales.toLocaleString() }}</div>
        </CardContent>
      </Card>
    </div>

    <!-- ===== 工具栏 ===== -->
    <div class="flex flex-wrap items-center gap-3">
      <!-- 搜索 -->
      <div class="relative w-60">
        <Search class="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          v-model="searchKeyword"
          placeholder="搜索商品名..."
          class="pl-8"
        />
      </div>

      <!-- 分类筛选 -->
      <Select v-model="filterCategory">
        <SelectTrigger class="w-36">
          <SelectValue placeholder="全部分类" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="c in categories"
            :key="c.value"
            :value="c.value"
          >
            {{ c.label }}
          </SelectItem>
        </SelectContent>
      </Select>

      <!-- 状态筛选 -->
      <Select v-model="filterStatus">
        <SelectTrigger class="w-32">
          <SelectValue placeholder="全部状态" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="s in statusOptions"
            :key="s.value"
            :value="s.value"
          >
            {{ s.label }}
          </SelectItem>
        </SelectContent>
      </Select>

      <!-- 库存紧张提示 -->
      <div v-if="stats.lowStockCount > 0" class="text-sm text-red-600">
        {{ stats.lowStockCount }} 个商品库存紧张
      </div>

      <div class="flex-1" />

      <!-- 批量操作 -->
      <template v-if="selectedIds.size > 0">
        <span class="text-sm text-muted-foreground">
          已选 {{ selectedIds.size }} 项
        </span>
        <Button size="sm" @click="batchAction('active')">批量上架</Button>
        <Button size="sm" variant="outline" @click="batchAction('inactive')">批量下架</Button>
        <Button size="sm" variant="destructive" @click="batchAction('delete')">批量删除</Button>
      </template>

      <Button v-if="selectedIds.size === 0" @click="openCreate">
        <Plus class="h-4 w-4" />
        新建商品
      </Button>
    </div>

    <!-- ===== 商品表格 ===== -->
    <!-- 加载态：skeleton -->
    <div v-if="store.loading" class="space-y-2">
      <Skeleton v-for="i in 5" :key="i" class="h-14 w-full" />
    </div>

    <!-- 空态 / 数据态 -->
    <div v-else class="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead class="w-10">
              <Checkbox v-model:checked="allSelected" />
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
        <TableBody v-if="filteredProducts.length > 0">
          <TableRow v-for="p in filteredProducts" :key="p.id">
            <TableCell>
              <Checkbox
                :checked="selectedIds.has(p.id)"
                @update:checked="toggleSelect(p.id)"
              />
            </TableCell>
            <TableCell>
              <span class="font-medium">{{ p.name }}</span>
            </TableCell>
            <TableCell>{{ p.category }}</TableCell>
            <TableCell>
              <div class="flex items-center gap-1.5">
                <ProductStatusBadge :status="p.status" />
                <!-- 库存预警 badge -->
                <Badge
                  v-if="isSoldOut(p)"
                  variant="destructive"
                  class="text-xs"
                  >售罄</Badge
                >
                <Badge
                  v-else-if="isLowStock(p)"
                  class="border-red-200 bg-red-100 text-red-700 text-xs hover:bg-red-100"
                  >库存紧张</Badge
                >
              </div>
            </TableCell>
            <TableCell>
              <span
                :class="{
                  'font-medium text-red-600': isLowStock(p) || isSoldOut(p),
                }"
              >
                {{ totalStock(p) }}
              </span>
            </TableCell>
            <TableCell class="font-mono text-sm">{{ priceRange(p) }}</TableCell>
            <TableCell>{{ p.salesCount }}</TableCell>
            <TableCell class="text-right">
              <div class="flex items-center justify-end gap-1">
                <Button size="icon-sm" variant="ghost" @click="viewDetail(p.id)">
                  <Eye class="h-4 w-4" />
                </Button>
                <Button size="icon-sm" variant="ghost" @click="openEdit(p)">
                  <Pencil class="h-4 w-4" />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  @click="deleteTarget = p"
                >
                  <Trash2 class="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
        <TableEmpty v-else :colspan="8">暂无商品</TableEmpty>
      </Table>
    </div>

    <!-- ===== 新建/编辑弹窗 ===== -->
    <ProductFormDialog
      v-if="dialogOpen"
      :product="editingProduct"
      @saved="onFormSaved"
      @close="dialogOpen = false"
    />

    <!-- ===== 删除确认对话框 ===== -->
    <div
      v-if="deleteTarget"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      @click.self="deleteTarget = null"
    >
      <div class="w-full max-w-sm rounded-lg bg-background p-6 shadow-lg">
        <h2 class="text-lg font-semibold">确认删除</h2>
        <p class="mt-2 text-sm text-muted-foreground">
          确定删除「{{ deleteTarget.name }}」吗？
        </p>
        <div class="mt-4 flex justify-end gap-2">
          <Button variant="outline" @click="deleteTarget = null">取消</Button>
          <Button variant="destructive" @click="confirmDelete">确认删除</Button>
        </div>
      </div>
    </div>
  </div>
</template>
