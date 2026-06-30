import type { Product, CreateProductInput, UpdateProductInput, Order } from '@/types'
import { seedProducts, seedOrders } from './data'

/** 模拟网络延迟 */
function delay(ms = 500): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms + Math.random() * 200))
}

/** 深拷贝 */
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

/**
 * 内存数据库。
 * 用闭包保持可变状态，API 调用可修改数据（模拟后端）。
 */
const products = clone(seedProducts)
const orders = clone(seedOrders)

/** 生成简单 ID */
function genId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** 获取所有商品（不含已删除） */
export async function fetchProducts(): Promise<Product[]> {
  await delay()
  return clone(products.filter((p) => !p.deleted))
}

/** 按 ID 获取商品（包含已删除，用于详情页） */
export async function fetchProductById(id: string): Promise<Product | undefined> {
  await delay()
  const p = products.find((p) => p.id === id)
  return p ? clone(p) : undefined
}

/** 新建商品 */
export async function createProduct(input: CreateProductInput): Promise<Product> {
  await delay()
  const now = new Date().toISOString().slice(0, 10)
  const product: Product = {
    ...input,
    id: genId(),
    skus: input.skus.map((s) => ({ ...s, id: genId() })),
    createdAt: now,
    updatedAt: now,
    deleted: false,
  }
  products.push(product)
  return clone(product)
}

/** 编辑商品 */
export async function updateProduct(id: string, input: UpdateProductInput): Promise<Product | undefined> {
  await delay()
  const idx = products.findIndex((p) => p.id === id)
  if (idx === -1) return undefined
  const now = new Date().toISOString().slice(0, 10)
  const existing = products[idx]
  // 保留已有 SKU 的 id，新增的给新 id
  const existingSkuIds = new Set(existing.skus.map((s) => s.id))
  const updatedSkus = input.skus.map((s) => {
    const sid = 'id' in s ? (s as { id: string }).id : undefined
    return sid && existingSkuIds.has(sid) ? ({ ...s, id: sid }) as typeof existing.skus[number] : { ...s, id: genId() }
  })
  products[idx] = {
    ...existing,
    name: input.name,
    category: input.category,
    status: input.status,
    description: input.description,
    skus: updatedSkus,
    lowStockThreshold: input.lowStockThreshold,
    salesCount: input.salesCount,
    updatedAt: now,
  }
  return clone(products[idx])
}

/** 软删除单个商品 */
export async function softDeleteProduct(id: string): Promise<boolean> {
  await delay()
  const p = products.find((p) => p.id === id)
  if (!p) return false
  p.deleted = true
  p.updatedAt = new Date().toISOString().slice(0, 10)
  return true
}

/** 批量软删除 */
export async function batchSoftDelete(ids: string[]): Promise<number> {
  await delay()
  let count = 0
  for (const id of ids) {
    const p = products.find((p) => p.id === id)
    if (p && !p.deleted) {
      p.deleted = true
      p.updatedAt = new Date().toISOString().slice(0, 10)
      count++
    }
  }
  return count
}

/** 批量上架 */
export async function batchActivate(ids: string[]): Promise<number> {
  await delay()
  let count = 0
  for (const id of ids) {
    const p = products.find((p) => p.id === id)
    if (p && !p.deleted) {
      p.status = 'active'
      p.updatedAt = new Date().toISOString().slice(0, 10)
      count++
    }
  }
  return count
}

/** 批量下架 */
export async function batchDeactivate(ids: string[]): Promise<number> {
  await delay()
  let count = 0
  for (const id of ids) {
    const p = products.find((p) => p.id === id)
    if (p && !p.deleted) {
      p.status = 'inactive'
      p.updatedAt = new Date().toISOString().slice(0, 10)
      count++
    }
  }
  return count
}

/** 按商品 ID 获取订单列表 */
export async function fetchOrdersByProductId(productId: string): Promise<Order[]> {
  await delay()
  return clone(orders.filter((o) => o.productId === productId))
}
