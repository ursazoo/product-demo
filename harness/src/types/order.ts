/** 订单状态 */
export const ORDER_STATUSES = ['待发货', '已发货', '已完成', '已取消'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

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
