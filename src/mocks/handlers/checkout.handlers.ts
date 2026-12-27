import { http, HttpResponse } from 'msw';
import { BASE, ok } from './base';
import { mockStore } from '../store';
import { OrderApi } from '../../app/core/models/order';
import { AdminOrderApi } from '../../app/core/models/admin-order';

const activeCheckouts = new Map<
  string,
  { id: string; userId: string; discount: number; couponCode: string | null }
>();

function buildCheckoutData(
  userId: string,
  checkoutId: string,
  discount = 0,
  couponCode: string | null = null
) {
  const cart = mockStore.getCart(userId);
  const shippingCost = 50;
  return {
    id: checkoutId,
    subtotal: cart.subtotal,
    discount,
    couponCode,
    tax: cart.tax,
    shippingCost,
    totalAmount: parseFloat((cart.subtotal - discount + cart.tax + shippingCost).toFixed(2)),
    status: 'PENDING',
  };
}

export const checkoutHandlers = [
  http.post(`${BASE}/checkout/:userId/initiate-checkout`, ({ params }) => {
    const userId = params['userId'] as string;
    const checkoutId = `checkout-${userId}-${Date.now()}`;
    activeCheckouts.set(checkoutId, { id: checkoutId, userId, discount: 0, couponCode: null });
    return HttpResponse.json(ok(buildCheckoutData(userId, checkoutId)));
  }),

  http.patch(`${BASE}/checkout/:userId`, ({ params }) => {
    const userId = params['userId'] as string;
    const existing = [...activeCheckouts.values()].find((c) => c.userId === userId);
    if (!existing)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'No active checkout' },
        { status: 404 }
      );
    return HttpResponse.json(
      ok(buildCheckoutData(userId, existing.id, existing.discount, existing.couponCode))
    );
  }),

  http.post(`${BASE}/checkout/:checkoutId/validate-coupon`, async ({ request }) => {
    const body = (await request.json()) as { code: string };
    const code = body.code?.toUpperCase();
    const COUPONS: Record<string, { discountAmount: number }> = {
      SAVE10: { discountAmount: 100 },
      FLAT50: { discountAmount: 50 },
      WELCOME20: { discountAmount: 200 },
    };
    const coupon = COUPONS[code];
    if (!coupon) {
      return HttpResponse.json(
        ok({ valid: false, code, discountAmount: 0, reason: 'Coupon not found' })
      );
    }
    return HttpResponse.json(
      ok({ valid: true, code, discountAmount: coupon.discountAmount, reason: null })
    );
  }),

  http.post(`${BASE}/checkout/:checkoutId/apply-coupon`, async ({ params, request }) => {
    const checkoutId = params['checkoutId'] as string;
    const body = (await request.json()) as { code: string };
    const code = body.code?.toUpperCase();
    const COUPONS: Record<string, number> = { SAVE10: 100, FLAT50: 50, WELCOME20: 200 };
    const discount = COUPONS[code] ?? 0;
    const existing = activeCheckouts.get(checkoutId);
    if (!existing)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Checkout not found' },
        { status: 404 }
      );
    existing.discount = discount;
    existing.couponCode = code;
    return HttpResponse.json(ok(buildCheckoutData(existing.userId, checkoutId, discount, code)));
  }),

  http.delete(`${BASE}/checkout/:checkoutId/coupon`, ({ params }) => {
    const checkoutId = params['checkoutId'] as string;
    const existing = activeCheckouts.get(checkoutId);
    if (!existing)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Checkout not found' },
        { status: 404 }
      );
    existing.discount = 0;
    existing.couponCode = null;
    return HttpResponse.json(ok(buildCheckoutData(existing.userId, checkoutId, 0, null)));
  }),

  http.post(`${BASE}/checkout/:checkoutId/confirm`, ({ params }) => {
    const checkoutId = params['checkoutId'] as string;
    const existing = activeCheckouts.get(checkoutId);
    if (!existing)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Checkout not found' },
        { status: 404 }
      );

    const cart = mockStore.getCart(existing.userId);
    const shippingAddress = {
      fullName: 'Demo User',
      phoneNumber: '0821234567',
      email: 'user@demo.com',
      streetAddress: '12 Main Street',
      city: 'Johannesburg',
      state: 'Gauteng',
      country: 'South Africa',
      postalCode: '2001',
    };

    const order: OrderApi = {
      id: `order-${Date.now()}`,
      orderNumber: `ORD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-4)}`,
      orderStatus: 'CONFIRMED',
      shippingMethod: 'STANDARD',
      paymentMethod: 'CREDIT_CARD',
      subtotal: cart.subtotal,
      discount: existing.discount,
      tax: cart.tax,
      totalAmount: parseFloat((cart.subtotal - existing.discount + cart.tax + 50).toFixed(2)),
      shippingCost: 50,
      createdAt: new Date().toISOString(),
      estimatedDeliveryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      orderItems: cart.items.map((item, i) => ({
        id: `item-new-${i}`,
        productId: item.productDTO.id,
        productTitle: item.productDTO.title,
        imageUrls: item.productDTO.imageUrls,
        quantity: item.quantity,
        unitPrice: item.productPrice,
        totalPrice: item.productPrice * item.quantity,
        discount: 0,
        tax: item.tax * item.quantity,
      })),
      shippingAddress,
      billingAddress: shippingAddress,
    };

    const adminOrder: AdminOrderApi = {
      ...order,
      customerInfo: {
        id: existing.userId,
        name: 'Demo User',
        email: 'user@demo.com',
        phone: '0821234567',
        createdAt: '',
        updatedAt: '',
      },
      refunds: [],
    };

    mockStore.orders.unshift(adminOrder);
    mockStore.clearCart(existing.userId);
    activeCheckouts.delete(checkoutId);

    return HttpResponse.json({
      status: 'success',
      statusCode: 201,
      message: 'Order placed',
      data: order,
    });
  }),
];
