import { Order } from '../../orders/entities/order.entity';
import { Cart } from '../entities/cart.entity';

export interface CartCheckoutResult {
  cart: Cart;
  orders: Order[];
}
