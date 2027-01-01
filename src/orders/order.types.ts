import { PlateSize } from "./order.pricing";

export type OrderSource =
  | "counter"
  | "captain"
  | "table_qr"
  | "order_desk";

export type OrderStatus =
  | "pending"
  | "preparing"
  | "ready"
  | "served"
  | "cancelled";

export interface OrderItemInput {
  plateSize?: PlateSize;
  itemId: string;
  quantity: number;
}

export interface CreateOrderInput {
  source: OrderSource;
  items: OrderItemInput[];
}

export interface OrderItem {
  plateSize: PlateSize;
  itemId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  id: string;
  source: OrderSource;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: Date;
}