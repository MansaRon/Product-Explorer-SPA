import { authHandlers } from './auth.handlers';
import { productsHandlers } from './products.handlers';
import { cartHandlers } from './cart.handlers';
import { wishlistHandlers } from './wishlist.handlers';
import { ordersHandlers } from './orders.handlers';
import { checkoutHandlers } from './checkout.handlers';
import { lookupHandlers } from './lookup.handlers';
import { adminHandlers } from './admin.handlers';

export const handlers = [
  ...authHandlers,
  ...productsHandlers,
  ...cartHandlers,
  ...wishlistHandlers,
  ...ordersHandlers,
  ...checkoutHandlers,
  ...lookupHandlers,
  ...adminHandlers,
];
