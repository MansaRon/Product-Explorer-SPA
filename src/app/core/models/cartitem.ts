import { Product } from './product';

export interface CartItem {
  productDTO: Product;
  quantity: number;
  discount: number;
  tax: number;
  productPrice: number;
}

export interface CartResponse {
  data: {
    cartItems: CartItem[];
    subtotal: number;
    tax: number;
    total: number;
    totalPrice: number;
  };
  message: string;
  status: string;
  statusCode: number;
}
