import { http, HttpResponse } from 'msw';
import { BASE } from './base';
import { mockStore } from '../store';

function cartResponse(cart: ReturnType<typeof mockStore.getCart>) {
  return HttpResponse.json({
    status: 'success',
    statusCode: 200,
    message: 'Success',
    data: {
      cartItems: cart.items,
      subtotal: cart.subtotal,
      tax: cart.tax,
      total: cart.total,
      totalPrice: cart.totalPrice,
    },
  });
}

export const cartHandlers = [
  http.get(`${BASE}/cart/:userId`, ({ params }) => {
    return cartResponse(mockStore.getCart(params['userId'] as string));
  }),

  http.post(`${BASE}/cart/:userId/add-item/:productId`, ({ params, request }) => {
    const url = new URL(request.url);
    const quantity = parseInt(url.searchParams.get('quantity') ?? '1', 10);
    const cart = mockStore.addToCart(
      params['userId'] as string,
      params['productId'] as string,
      quantity
    );
    return cartResponse(cart);
  }),

  http.delete(`${BASE}/cart/:userId/delete-item/:productId`, ({ params }) => {
    const cart = mockStore.removeFromCart(
      params['userId'] as string,
      params['productId'] as string
    );
    return cartResponse(cart);
  }),

  http.patch(`${BASE}/cart/:userId/update-item/:productId`, ({ params, request }) => {
    const url = new URL(request.url);
    const quantity = parseInt(url.searchParams.get('newQuantity') ?? '1', 10);
    const cart = mockStore.updateCartQuantity(
      params['userId'] as string,
      params['productId'] as string,
      quantity
    );
    return cartResponse(cart);
  }),

  http.delete(`${BASE}/cart/:userId/clear`, ({ params }) => {
    const cart = mockStore.clearCart(params['userId'] as string);
    return cartResponse(cart);
  }),
];
