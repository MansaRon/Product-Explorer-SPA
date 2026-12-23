import { http, HttpResponse } from 'msw';
import { BASE, ok } from './base';
import { mockStore } from '../store';
import { MOCK_ORDERS } from '../data/orders.data';
import { AdminStatistics } from '../../app/core/models/admin-stats';

const mockStats: AdminStatistics = {
  totalOrders: 48,
  pendingOrders: 5,
  confirmedOrders: 8,
  processingOrders: 6,
  shippedOrders: 7,
  deliveredOrders: 18,
  cancelledOrders: 3,
  refundedOrders: 1,
  totalRevenue: 187654.5,
  averageOrderValue: 3909.47,
  totalCustomers: 24,
  topSellingProducts: [
    {
      productId: 'prod-001',
      title: 'Wireless Noise-Cancelling Headphones',
      quantitySold: 12,
      revenue: 29988,
    },
    {
      productId: 'prod-010',
      title: 'Clean Code by Robert C. Martin',
      quantitySold: 24,
      revenue: 8376,
    },
    { productId: 'prod-016', title: 'Adjustable Dumbbell Set', quantitySold: 8, revenue: 31992 },
    { productId: 'prod-003', title: '27" 4K IPS Monitor', quantitySold: 5, revenue: 34995 },
    { productId: 'prod-014', title: 'Precision Coffee Grinder', quantitySold: 10, revenue: 21990 },
  ],
  salesByDay: Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 13 + i);
    return {
      date: d.toISOString().split('T')[0],
      orderCount: Math.floor(Math.random() * 6) + 1,
      revenue: Math.floor(Math.random() * 15000) + 3000,
    };
  }),
};

export const ordersHandlers = [
  // User orders
  http.get(`${BASE}/order/user/:userId`, ({ params }) => {
    const orders = MOCK_ORDERS.filter(() => params['userId'] === 'mock-user-001');
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Success',
      data: orders,
    });
  }),

  http.get(`${BASE}/order/:userId/:orderId`, ({ params }) => {
    const order = MOCK_ORDERS.find((o) => o.id === params['orderId']);
    if (!order)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Order not found' },
        { status: 404 }
      );
    return HttpResponse.json(ok(order));
  }),

  http.get(`${BASE}/order/:userId/:orderId/track`, ({ params }) => {
    const order = MOCK_ORDERS.find((o) => o.id === params['orderId']);
    if (!order)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Order not found' },
        { status: 404 }
      );
    return HttpResponse.json(
      ok({
        orderNumber: order.orderNumber,
        currentStatus: order.orderStatus,
        shippingMethod: order.shippingMethod,
        cancellable: order.orderStatus === 'PENDING' || order.orderStatus === 'CONFIRMED',
        placedAt: order.createdAt,
        estimatedDeliveryDate: order.estimatedDeliveryDate,
        deliveredDate: order.deliveredDate,
        history: [
          { status: 'PENDING', timestamp: order.createdAt ?? '', notes: 'Order placed' },
          { status: 'CONFIRMED', timestamp: order.createdAt ?? '', notes: 'Payment confirmed' },
          ...(order.orderStatus === 'DELIVERED'
            ? [
                { status: 'PROCESSING', timestamp: '', notes: 'Being prepared' },
                { status: 'SHIPPED', timestamp: '', notes: 'Handed to courier' },
                { status: 'DELIVERED', timestamp: order.deliveredDate ?? '', notes: 'Delivered' },
              ]
            : [{ status: order.orderStatus, timestamp: '', notes: '' }]),
        ],
      })
    );
  }),

  http.post(`${BASE}/order/:userId/:orderId/cancel`, ({ params }) => {
    const order = MOCK_ORDERS.find((o) => o.id === params['orderId']);
    if (!order)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Order not found' },
        { status: 404 }
      );
    order.orderStatus = 'CANCELLED';
    return HttpResponse.json(ok(order, 'Order cancelled'));
  }),

  // Admin orders
  http.get(`${BASE}/order/admin/all`, ({ request }) => {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') ?? '0', 10);
    const size = parseInt(url.searchParams.get('size') ?? '10', 10);
    const status = url.searchParams.get('status') ?? '';
    const search = (url.searchParams.get('search') ?? '').toLowerCase();

    let filtered = [...mockStore.orders];
    if (status && status !== 'ALL') filtered = filtered.filter((o) => o.orderStatus === status);
    if (search)
      filtered = filtered.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(search) ||
          o.customerInfo?.name?.toLowerCase().includes(search)
      );

    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    const pageOrders = filtered.slice(page * size, (page + 1) * size);

    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Success',
      data: {
        orders: pageOrders,
        pageNo: page,
        pageSize: size,
        totalElements,
        totalPages,
        last: page >= totalPages - 1,
      },
    });
  }),

  http.get(`${BASE}/order/admin/statistics`, () => {
    return HttpResponse.json(ok(mockStats));
  }),

  http.get(`${BASE}/order/admin/:id`, ({ params }) => {
    const order = mockStore.orders.find((o) => o.id === params['id']);
    if (!order)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Order not found' },
        { status: 404 }
      );
    return HttpResponse.json(ok(order));
  }),

  http.patch(`${BASE}/order/admin/:id/status`, async ({ params, request }) => {
    const body = (await request.json()) as { newStatus: string };
    const order = mockStore.orders.find((o) => o.id === params['id']);
    if (!order)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Order not found' },
        { status: 404 }
      );
    order.orderStatus = body.newStatus;
    return HttpResponse.json(ok(order, 'Status updated'));
  }),

  http.patch(`${BASE}/order/admin/:id/pricing`, async ({ params, request }) => {
    const body = (await request.json()) as { discount?: number; shippingCost?: number };
    const order = mockStore.orders.find((o) => o.id === params['id']);
    if (!order)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Order not found' },
        { status: 404 }
      );
    if (body.discount !== undefined) order.discount = body.discount;
    if (body.shippingCost !== undefined) order.shippingCost = body.shippingCost;
    return HttpResponse.json(ok(order, 'Pricing updated'));
  }),

  http.post(`${BASE}/order/admin/:id/rebook`, ({ params }) => {
    const order = mockStore.orders.find((o) => o.id === params['id']);
    if (!order)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Order not found' },
        { status: 404 }
      );
    order.orderStatus = 'CONFIRMED';
    return HttpResponse.json(ok(order, 'Order rebooked'));
  }),

  http.delete(`${BASE}/order/admin/stale`, () => {
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: '0 stale orders deleted',
    });
  }),
];
