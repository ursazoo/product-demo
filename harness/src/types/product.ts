/** 商品分类 */
export const CATEGORIES = ['电子产品', '服装', '食品', '图书', '其他'] as const
export type Category = (typeof CATEGORIES)[number]

/** 商品状态 */
export const PRODUCT_STATUSES = ['active', 'inactive', 'draft'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  active: '在售',
  inactive: '下架',
  draft: '草稿',
}

/** 规格 */
export interface Sku {
  id: string
  sku: string
  price: number
  stock: number
  specs: Record<string, string>
}

/** 商品 */
export interface Product {
  id: string
  name: string
  category: Category
  status: ProductStatus
  description: string
  skus: Sku[]
  lowStockThreshold: number
  salesCount: number
  createdAt: string
  updatedAt: string
  deleted: boolean
}

/** 创建商品时的输入（不含服务端生成的字段） */
export interface CreateProductInput {
  name: string
  category: Category
  status: ProductStatus
  description: string
  skus: Omit<Sku, 'id'>[]
  lowStockThreshold: number
  salesCount: number
}

/** 编辑商品时的输入 */
export type UpdateProductInput = CreateProductInput

/** 派生：总库存 = Σ SKU.stock */
export function totalStock(skus: Sku[]): number {
  return skus.reduce((sum, s) => sum + s.stock, 0)
}

/** 派生：价格区间最低价 */
export function minPrice(skus: Sku[]): number {
  if (skus.length === 0) return 0
  return Math.min(...skus.map((s) => s.price))
}

/** 派生：价格区间最高价 */
export function maxPrice(skus: Sku[]): number {
  if (skus.length === 0) return 0
  return Math.max(...skus.map((s) => s.price))
}

/** 格式化价格区间显示 */
export function formatPriceRange(skus: Sku[]): string {
  if (skus.length === 0) return '¥0'
  const min = minPrice(skus)
  const max = maxPrice(skus)
  if (min === max) return `¥${min}`
  return `¥${min} ~ ¥${max}`
}

/** 判断是否库存紧张（总库存 ≤ 阈值 且 > 0） */
export function isLowStock(product: Product): boolean {
  const stock = totalStock(product.skus)
  return stock > 0 && stock <= product.lowStockThreshold
}

/** 判断是否售罄（总库存 = 0） */
export function isSoldOut(product: Product): boolean {
  return totalStock(product.skus) === 0
}
