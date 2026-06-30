<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductStore } from '@/stores/product'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ArrowLeft } from 'lucide-vue-next'
import type { Product, Order } from '@/types'
import { PRODUCT_STATUS_LABELS, totalStock, formatPriceRange } from '@/types'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()
const store = useProductStore()

const loading = ref(true)
const product = ref<Product | null>(null)
const orders = ref<Order[]>([])
const ordersLoading = ref(false)

onMounted(async () => {
  const id = route.params.id as string
  try {
    const p = await store.loadProductById(id)
    if (!p) {
      toast.error('商品不存在')
      router.replace('/products')
      return
    }
    product.value = p
    // 加载关联订单
    ordersLoading.value = true
    try {
      orders.value = await store.loadOrders(id)
    } catch {
      toast.error('加载订单失败')
    } finally {
      ordersLoading.value = false
    }
  } catch {
    toast.error('加载商品详情失败')
  } finally {
    loading.value = false
  }
})

/** 订单状态颜色 */
function orderStatusClass(status: string) {
  const map: Record<string, string> = {
    '待发货': 'bg-blue-100 text-blue-700 border-blue-200',
    '已发货': 'bg-yellow-50 text-yellow-700 border-yellow-200',
    '已完成': 'bg-green-100 text-green-700 border-green-200',
    '已取消': 'bg-gray-100 text-gray-600 border-gray-200',
  }
  return map[status] || ''
}

function goBack() {
  router.push('/products')
}
</script>

<template>
  <div class="p-6">
    <!-- 返回按钮 -->
    <button class="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" @click="goBack">
      <ArrowLeft class="size-4" /> 返回列表
    </button>

    <!-- 加载骨架 -->
    <template v-if="loading">
      <Skeleton class="mb-2 h-8 w-64" />
      <Skeleton class="mb-6 h-5 w-48" />
      <Skeleton class="h-40 w-full rounded-lg" />
    </template>

    <!-- 内容 -->
    <template v-else-if="product">
      <!-- 已删除提示 -->
      <div v-if="product.deleted" class="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
        该商品已被删除
      </div>

      <!-- 标题行 -->
      <div class="flex items-center gap-3">
        <h1 class="text-2xl font-semibold">{{ product.name }}</h1>
        <Badge
          :class="{
            'bg-green-100 text-green-700 border-green-200': product.status === 'active',
            'bg-gray-100 text-gray-600 border-gray-200': product.status === 'inactive',
            'bg-yellow-50 text-yellow-700 border-yellow-200': product.status === 'draft',
          }"
        >
          {{ PRODUCT_STATUS_LABELS[product.status] }}
        </Badge>
      </div>

      <!-- 基本信息卡片 -->
      <Card class="mt-6">
        <CardHeader>
          <CardTitle>基本信息</CardTitle>
        </CardHeader>
        <CardContent>
          <dl class="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt class="text-muted-foreground">分类</dt>
              <dd class="mt-0.5 font-medium">{{ product.category }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">累计销量</dt>
              <dd class="mt-0.5 font-medium">{{ product.salesCount }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">低库存阈值</dt>
              <dd class="mt-0.5 font-medium">{{ product.lowStockThreshold }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">总库存</dt>
              <dd class="mt-0.5 font-medium">{{ totalStock(product.skus) }}（{{ formatPriceRange(product.skus) }}）</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">创建时间</dt>
              <dd class="mt-0.5 font-medium">{{ product.createdAt }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">更新时间</dt>
              <dd class="mt-0.5 font-medium">{{ product.updatedAt }}</dd>
            </div>
            <div class="col-span-2">
              <dt class="text-muted-foreground">描述</dt>
              <dd class="mt-0.5 font-medium">{{ product.description || '暂无描述' }}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <!-- SKU 列表 -->
      <Card class="mt-6">
        <CardHeader>
          <CardTitle>SKU 规格</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU 编码</TableHead>
                  <TableHead>价格</TableHead>
                  <TableHead>库存</TableHead>
                  <TableHead>规格</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="sku in product.skus" :key="sku.id">
                  <TableCell class="font-mono text-sm">{{ sku.sku }}</TableCell>
                  <TableCell>¥{{ sku.price }}</TableCell>
                  <TableCell>{{ sku.stock }}</TableCell>
                  <TableCell>
                    <span v-if="Object.keys(sku.specs).length === 0" class="text-muted-foreground">—</span>
                    <span v-else>
                      {{ Object.entries(sku.specs).map(([k, v]) => `${k}: ${v}`).join('，') }}
                    </span>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <!-- 关联订单 -->
      <Card class="mt-6">
        <CardHeader>
          <CardTitle>关联订单</CardTitle>
        </CardHeader>
        <CardContent>
          <!-- 订单加载中 -->
          <div v-if="ordersLoading" class="space-y-2">
            <Skeleton v-for="i in 3" :key="i" class="h-10 w-full" />
          </div>

          <!-- 无订单 -->
          <p v-else-if="orders.length === 0" class="py-6 text-center text-sm text-muted-foreground">暂无关联订单</p>

          <!-- 订单表格 -->
          <div v-else class="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>订单编号</TableHead>
                  <TableHead>数量</TableHead>
                  <TableHead>金额</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>下单时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="order in orders" :key="order.id">
                  <TableCell class="font-mono text-xs">{{ order.id }}</TableCell>
                  <TableCell>{{ order.quantity }}</TableCell>
                  <TableCell>¥{{ order.amount }}</TableCell>
                  <TableCell>
                    <Badge :class="orderStatusClass(order.status)">{{ order.status }}</Badge>
                  </TableCell>
                  <TableCell>{{ order.createdAt }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
