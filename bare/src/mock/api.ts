import type { Product, ProductFormData, Order } from '@/types'
import { seedProducts, seedOrders } from './data'

/** 模拟 400–600ms 网络延迟 */
function delay(): Promise<void> {
  const ms = 400 + Math.random() * 200
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** 内存中的商品数据（深拷贝种子数据） */
let products: Product[] = JSON.parse(JSON.stringify(seedProducts))
const orders: Order[] = JSON.parse(JSON.stringify(seedOrders))

/** 生成简短唯一 ID */
function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** 获取所有未删除的商品 */
export async function fetchProducts(): Promise<Product[]> {
  await delay()
  return products.filter((p) => !p.deleted)
}

/** 获取单个商品（含已删除） */
export async function fetchProduct(id: string): Promise<Product | undefined> {
  await delay()
  return products.find((p) => p.id === id)
}

/** 新建商品 */
export async function createProduct(
  data: ProductFormData,
): Promise<Product> {
  await delay()
  const now = new Date().toISOString().slice(0, 10)
  const product: Product = {
    id: uid(),
    name: data.name,
    category: data.category,
    status: data.status,
    description: data.description,
    skus: data.skus.map((s) => ({ ...s, id: uid() })),
    lowStockThreshold: data.lowStockThreshold,
    salesCount: 0,
    createdAt: now,
    updatedAt: now,
    deleted: false,
  }
  products.unshift(product)
  return product
}

/** 编辑商品 */
export async function updateProduct(
  id: string,
  data: ProductFormData,
): Promise<Product> {
  await delay()
  const idx = products.findIndex((p) => p.id === id)
  if (idx === -1) throw new Error('商品不存在')
  const existing = products[idx]
  // 保留已有 SKU 的 id，新增的 SKU 给新 id
  const existingSkuIds = new Set(data.skus.map((s) => s.id))
  const updatedSkus = data.skus.map((s) => {
    if (existingSkuIds.has(s.id) && existing.skus.some((es) => es.id === s.id)) {
      return s
    }
    return { ...s, id: uid() }
  })
  products[idx] = {
    ...existing,
    name: data.name,
    category: data.category,
    status: data.status,
    description: data.description,
    skus: updatedSkus,
    lowStockThreshold: data.lowStockThreshold,
    updatedAt: new Date().toISOString().slice(0, 10),
  }
  return products[idx]
}

/** 软删除单个商品 */
export async function deleteProduct(id: string): Promise<void> {
  await delay()
  const idx = products.findIndex((p) => p.id === id)
  if (idx === -1) throw new Error('商品不存在')
  products[idx] = { ...products[idx], deleted: true, updatedAt: new Date().toISOString().slice(0, 10) }
}

/** 批量软删除 */
export async function batchDeleteProducts(ids: string[]): Promise<void> {
  await delay()
  for (const id of ids) {
    const idx = products.findIndex((p) => p.id === id)
    if (idx !== -1) {
      products[idx] = {
        ...products[idx],
        deleted: true,
        updatedAt: new Date().toISOString().slice(0, 10),
      }
    }
  }
}

/** 批量修改状态 */
export async function batchUpdateStatus(
  ids: string[],
  status: Product['status'],
): Promise<void> {
  await delay()
  for (const id of ids) {
    const idx = products.findIndex((p) => p.id === id)
    if (idx !== -1) {
      products[idx] = {
        ...products[idx],
        status,
        updatedAt: new Date().toISOString().slice(0, 10),
      }
    }
  }
}

/** 获取某商品的关联订单 */
export async function fetchOrders(productId: string): Promise<Order[]> {
  await delay()
  return orders.filter((o) => o.productId === productId)
}
