import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Product, CreateProductInput, UpdateProductInput, Order } from '@/types'
import { isLowStock } from '@/types'
import {
  fetchProducts,
  fetchProductById,
  createProduct,
  updateProduct,
  softDeleteProduct,
  batchSoftDelete,
  batchActivate,
  batchDeactivate,
  fetchOrdersByProductId,
} from '@/mock'

export const useProductStore = defineStore('product', () => {
  // ---- 状态 ----
  const products = ref<Product[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ---- 派生 ----
  /** 商品总数（不含已删除） */
  const totalCount = computed(() => products.value.length)

  /** 在售商品数 */
  const activeCount = computed(() => products.value.filter((p) => p.status === 'active').length)

  /** 库存紧张商品数 */
  const lowStockCount = computed(() => products.value.filter((p) => isLowStock(p)).length)

  /** 总销量（草稿不计入） */
  const totalSales = computed(() =>
    products.value.filter((p) => p.status !== 'draft').reduce((sum, p) => sum + p.salesCount, 0),
  )

  // ---- 动作 ----
  async function loadProducts() {
    loading.value = true
    error.value = null
    try {
      products.value = await fetchProducts()
    } catch (e) {
      error.value = '加载商品列表失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function loadProductById(id: string): Promise<Product | undefined> {
    error.value = null
    try {
      return await fetchProductById(id)
    } catch (e) {
      error.value = '加载商品详情失败'
      throw e
    }
  }

  async function addProduct(input: CreateProductInput): Promise<Product> {
    const product = await createProduct(input)
    // 新建的商品如果不是已删除状态，加入列表
    if (!product.deleted) {
      products.value.push(product)
    }
    return product
  }

  async function editProduct(id: string, input: UpdateProductInput): Promise<Product> {
    const product = await updateProduct(id, input)
    if (!product) throw new Error('商品不存在')
    // 原地替换列表中的商品
    const idx = products.value.findIndex((p) => p.id === id)
    if (idx !== -1) {
      if (!product.deleted) {
        products.value[idx] = product
      } else {
        products.value.splice(idx, 1)
      }
    }
    return product
  }

  async function removeProduct(id: string): Promise<void> {
    await softDeleteProduct(id)
    const idx = products.value.findIndex((p) => p.id === id)
    if (idx !== -1) products.value.splice(idx, 1)
  }

  async function batchRemove(ids: string[]): Promise<number> {
    const count = await batchSoftDelete(ids)
    if (count > 0) {
      const idSet = new Set(ids)
      products.value = products.value.filter((p) => !idSet.has(p.id))
    }
    return count
  }

  async function batchSetActive(ids: string[]): Promise<number> {
    const count = await batchActivate(ids)
    if (count > 0) {
      const idSet = new Set(ids)
      for (const p of products.value) {
        if (idSet.has(p.id)) p.status = 'active'
      }
    }
    return count
  }

  async function batchSetInactive(ids: string[]): Promise<number> {
    const count = await batchDeactivate(ids)
    if (count > 0) {
      const idSet = new Set(ids)
      for (const p of products.value) {
        if (idSet.has(p.id)) p.status = 'inactive'
      }
    }
    return count
  }

  async function loadOrders(productId: string): Promise<Order[]> {
    try {
      return await fetchOrdersByProductId(productId)
    } catch (e) {
      error.value = '加载订单失败'
      throw e
    }
  }

  return {
    products,
    loading,
    error,
    totalCount,
    activeCount,
    lowStockCount,
    totalSales,
    loadProducts,
    loadProductById,
    addProduct,
    editProduct,
    removeProduct,
    batchRemove,
    batchSetActive,
    batchSetInactive,
    loadOrders,
  }
})
