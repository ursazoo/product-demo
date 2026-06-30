<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Calendar, Tag, BarChart3 } from 'lucide-vue-next'
import { useProductStore } from '@/stores/product'
import type { Product, Order } from '@/types'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import OrderStatusBadge from '@/components/OrderStatusBadge.vue'

const route = useRoute()
const router = useRouter()
const store = useProductStore()

const product = ref<Product | null>(null)
const orders = ref<Order[]>([])
const loading = ref(true)

function goBack() {
  router.push('/products')
}

onMounted(async () => {
  const id = route.params.id as string
  const p = await store.getById(id)
  if (!p) {
    router.push('/products')
    return
  }
  product.value = p
  orders.value = await store.getOrders(id)
  loading.value = false
})
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-6 p-6">
    <!-- 加载态 -->
    <template v-if="loading">
      <div class="space-y-4">
        <Skeleton class="h-8 w-48" />
        <Skeleton class="h-40 w-full" />
        <Skeleton class="h-60 w-full" />
      </div>
    </template>

    <template v-else-if="product">
      <!-- 已删除提示 -->
      <div
        v-if="product.deleted"
        class="rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800"
      >
        该商品已删除
      </div>

      <!-- 顶部信息 -->
      <div class="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" @click="goBack">
          <ArrowLeft class="h-4 w-4" />
        </Button>
        <h1 class="text-2xl font-semibold">{{ product.name }}</h1>
        <ProductStatusBadge :status="product.status" />
      </div>

      <!-- 基本信息卡片 -->
      <Card>
        <CardHeader>
          <CardTitle class="text-base">基本信息</CardTitle>
        </CardHeader>
        <CardContent class="space-y-3">
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div class="flex items-center gap-2">
              <Tag class="h-4 w-4 text-muted-foreground" />
              <span class="text-muted-foreground">分类：</span>
              <span>{{ product.category }}</span>
            </div>
            <div class="flex items-center gap-2">
              <BarChart3 class="h-4 w-4 text-muted-foreground" />
              <span class="text-muted-foreground">累计销量：</span>
              <span>{{ product.salesCount }}</span>
            </div>
            <div class="flex items-center gap-2">
              <Calendar class="h-4 w-4 text-muted-foreground" />
              <span class="text-muted-foreground">创建时间：</span>
              <span>{{ product.createdAt }}</span>
            </div>
            <div class="flex items-center gap-2">
              <Calendar class="h-4 w-4 text-muted-foreground" />
              <span class="text-muted-foreground">更新时间：</span>
              <span>{{ product.updatedAt }}</span>
            </div>
          </div>
          <div v-if="product.description" class="text-sm">
            <span class="text-muted-foreground">描述：</span>
            <span>{{ product.description }}</span>
          </div>
        </CardContent>
      </Card>

      <!-- SKU 列表 -->
      <Card>
        <CardHeader>
          <CardTitle class="text-base"
            >SKU 规格列表（{{ product.skus.length }}）</CardTitle
          >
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
                    <span
                      v-for="(v, k, i) in sku.specs"
                      :key="k"
                      class="text-sm text-muted-foreground"
                    >
                      {{ k }}：{{ v }}<span v-if="i < Object.keys(sku.specs).length - 1">；</span>
                    </span>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <!-- 关联订单 -->
      <Card>
        <CardHeader>
          <CardTitle class="text-base"
            >关联订单（{{ orders.length }}）</CardTitle
          >
        </CardHeader>
        <CardContent>
          <div
            v-if="orders.length === 0"
            class="py-6 text-center text-sm text-muted-foreground"
          >
            暂无关联订单
          </div>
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
                <TableRow v-for="ord in orders" :key="ord.id">
                  <TableCell class="font-mono text-sm">{{ ord.id }}</TableCell>
                  <TableCell>{{ ord.quantity }}</TableCell>
                  <TableCell>¥{{ ord.amount }}</TableCell>
                  <TableCell>
                    <OrderStatusBadge :status="ord.status" />
                  </TableCell>
                  <TableCell class="text-sm text-muted-foreground">
                    {{ ord.createdAt }}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
