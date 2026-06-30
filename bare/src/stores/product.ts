import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Product, ProductFormData, Order } from '@/types'
import {
  fetchProducts,
  fetchProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  batchDeleteProducts,
  batchUpdateStatus,
  fetchOrders,
} from '@/mock/api'

export const useProductStore = defineStore('product', () => {
  // --- 状态 ---
  const products = ref<Product[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // --- 派生：仅展示未删除的商品 ---
  const activeProducts = computed(() => products.value.filter((p) => !p.deleted))

  // --- 操作 ---

  /** 加载商品列表 */
  async function load() {
    loading.value = true
    error.value = null
    try {
      products.value = await fetchProducts()
    } catch (e) {
      error.value = '加载商品列表失败'
      console.error(e)
    } finally {
      loading.value = false
    }
  }

  /** 获取单个商品（含已删除） */
  async function getById(id: string): Promise<Product | undefined> {
    return fetchProduct(id)
  }

  /** 新建商品 */
  async function create(data: ProductFormData): Promise<Product> {
    const p = await createProduct(data)
    products.value.unshift(p)
    return p
  }

  /** 编辑商品 */
  async function update(id: string, data: ProductFormData): Promise<Product> {
    const p = await updateProduct(id, data)
    const idx = products.value.findIndex((x) => x.id === id)
    if (idx !== -1) products.value[idx] = p
    return p
  }

  /** 软删除商品 */
  async function remove(id: string): Promise<void> {
    await deleteProduct(id)
    const idx = products.value.findIndex((p) => p.id === id)
    if (idx !== -1) {
      products.value[idx] = { ...products.value[idx], deleted: true }
    }
  }

  /** 批量软删除 */
  async function batchRemove(ids: string[]): Promise<void> {
    await batchDeleteProducts(ids)
    for (const id of ids) {
      const idx = products.value.findIndex((p) => p.id === id)
      if (idx !== -1) {
        products.value[idx] = { ...products.value[idx], deleted: true }
      }
    }
  }

  /** 批量修改状态 */
  async function batchStatus(ids: string[], status: Product['status']): Promise<void> {
    await batchUpdateStatus(ids, status)
    for (const id of ids) {
      const idx = products.value.findIndex((p) => p.id === id)
      if (idx !== -1) {
        products.value[idx] = { ...products.value[idx], status }
      }
    }
  }

  /** 获取关联订单 */
  async function getOrders(productId: string): Promise<Order[]> {
    return fetchOrders(productId)
  }

  return {
    products,
    loading,
    error,
    activeProducts,
    load,
    getById,
    create,
    update,
    remove,
    batchRemove,
    batchStatus,
    getOrders,
  }
})
