/** 商品分类 */
export type Category = '电子产品' | '服装' | '食品' | '图书' | '其他'

/** 商品状态 */
export type ProductStatus = 'active' | 'inactive' | 'draft'

/** 订单状态 */
export type OrderStatus = '待发货' | '已发货' | '已完成' | '已取消'

/** 规格 */
export interface Sku {
  id: string
  /** SKU 编码，同一商品内不可重复 */
  sku: string
  /** 价格，必须 > 0 */
  price: number
  /** 库存，≥ 0 */
  stock: number
  /** 规格键值，如 {颜色:"黑色", 尺码:"L"} */
  specs: Record<string, string>
}

/** 商品 */
export interface Product {
  id: string
  /** 商品名，必填 */
  name: string
  /** 分类 */
  category: Category
  /** 状态 */
  status: ProductStatus
  /** 描述 */
  description: string
  /** 多规格，至少 1 个 */
  skus: Sku[]
  /** 低库存阈值 */
  lowStockThreshold: number
  /** 累计销量 */
  salesCount: number
  /** 创建时间 */
  createdAt: string
  /** 更新时间 */
  updatedAt: string
  /** 软删除标记 */
  deleted: boolean
}

/** 订单 */
export interface Order {
  id: string
  productId: string
  productName: string
  quantity: number
  amount: number
  status: OrderStatus
  createdAt: string
}

/** 新建/编辑商品表单数据 */
export interface ProductFormData {
  name: string
  category: Category
  status: ProductStatus
  description: string
  lowStockThreshold: number
  skus: Sku[]
}
