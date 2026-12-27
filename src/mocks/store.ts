import { CartItem } from '../app/core/models/cartitem';
import { WishlistItem } from '../app/core/models/wishlist';
import { MOCK_PRODUCTS } from './data/products.data';
import { MOCK_ADMIN_USERS } from './data/users.data';
import { MOCK_ADMIN_ORDERS } from './data/orders.data';
import { AdminOrderApi } from '../app/core/models/admin-order';
import { AdminUserApi } from '../app/core/models/admin-user';

export interface CartStore {
  items: CartItem[];
  subtotal: number;
  tax: number;
  total: number;
  totalPrice: number;
}

function emptyCart(): CartStore {
  return { items: [], subtotal: 0, tax: 0, total: 0, totalPrice: 0 };
}

function recalc(items: CartItem[]): CartStore {
  const subtotal = items.reduce((s, i) => s + i.productPrice * i.quantity, 0);
  const tax = parseFloat((subtotal * 0.15).toFixed(2));
  const total = parseFloat((subtotal + tax).toFixed(2));
  return { items, subtotal, tax, total, totalPrice: total };
}

class MockStore {
  private carts = new Map<string, CartStore>();
  private wishlists = new Map<string, WishlistItem[]>();

  orders: AdminOrderApi[] = [...MOCK_ADMIN_ORDERS];
  users: AdminUserApi[] = [...MOCK_ADMIN_USERS];
  products = [...MOCK_PRODUCTS];

  // ── Cart ──────────────────────────────────────────────────────────────────

  getCart(userId: string): CartStore {
    return this.carts.get(userId) ?? emptyCart();
  }

  addToCart(userId: string, productId: string, quantity: number): CartStore {
    const store = this.getCart(userId);
    const product = MOCK_PRODUCTS.find((p) => p.id === productId);
    if (!product) return store;

    const existing = store.items.find((i) => i.productDTO.id === productId);
    let newItems: CartItem[];

    if (existing) {
      newItems = store.items.map((i) =>
        i.productDTO.id === productId ? { ...i, quantity: i.quantity + quantity } : i
      );
    } else {
      const item: CartItem = {
        productDTO: product,
        quantity,
        discount: 0,
        tax: parseFloat((product.price * 0.15).toFixed(2)),
        productPrice: product.price,
      };
      newItems = [...store.items, item];
    }

    const updated = recalc(newItems);
    this.carts.set(userId, updated);
    return updated;
  }

  removeFromCart(userId: string, productId: string): CartStore {
    const store = this.getCart(userId);
    const newItems = store.items.filter((i) => i.productDTO.id !== productId);
    const updated = recalc(newItems);
    this.carts.set(userId, updated);
    return updated;
  }

  updateCartQuantity(userId: string, productId: string, quantity: number): CartStore {
    const store = this.getCart(userId);
    const newItems =
      quantity <= 0
        ? store.items.filter((i) => i.productDTO.id !== productId)
        : store.items.map((i) => (i.productDTO.id === productId ? { ...i, quantity } : i));
    const updated = recalc(newItems);
    this.carts.set(userId, updated);
    return updated;
  }

  clearCart(userId: string): CartStore {
    const empty = emptyCart();
    this.carts.set(userId, empty);
    return empty;
  }

  // ── Wishlist ──────────────────────────────────────────────────────────────

  getWishlist(userId: string): WishlistItem[] {
    return this.wishlists.get(userId) ?? [];
  }

  addToWishlist(userId: string, productId: string): WishlistItem | null {
    const product = MOCK_PRODUCTS.find((p) => p.id === productId);
    if (!product) return null;
    const list = this.getWishlist(userId);
    if (list.some((i) => i.productID === productId))
      return list.find((i) => i.productID === productId)!;
    const item: WishlistItem = {
      id: `wish-${userId}-${productId}`,
      userID: userId,
      productID: productId,
      productDTO: product,
    };
    this.wishlists.set(userId, [...list, item]);
    return item;
  }

  removeFromWishlist(userId: string, productId: string): void {
    const list = this.getWishlist(userId);
    this.wishlists.set(
      userId,
      list.filter((i) => i.productID !== productId)
    );
  }
}

export const mockStore = new MockStore();
