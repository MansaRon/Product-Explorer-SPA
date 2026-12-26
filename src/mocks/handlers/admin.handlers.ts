import { http, HttpResponse } from 'msw';
import { BASE, ok } from './base';
import { mockStore } from '../store';
import { Coupon } from '../../app/core/models/coupon';
import { AdminUserApi } from '../../app/core/models/admin-user';

const mockCoupons: Coupon[] = [
  {
    id: 'coup-1',
    code: 'SAVE10',
    amount: 100,
    minSpend: 500,
    expiresAt: '2025-12-31T23:59:59Z',
    usageLimit: 100,
    usedCount: 12,
    active: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-10-01T00:00:00Z',
  },
  {
    id: 'coup-2',
    code: 'FLAT50',
    amount: 50,
    minSpend: 200,
    expiresAt: '2025-06-30T23:59:59Z',
    usageLimit: 200,
    usedCount: 87,
    active: true,
    createdAt: '2024-02-01T00:00:00Z',
    updatedAt: '2024-10-01T00:00:00Z',
  },
  {
    id: 'coup-3',
    code: 'WELCOME20',
    amount: 200,
    minSpend: 1000,
    expiresAt: '2024-12-31T23:59:59Z',
    usageLimit: 50,
    usedCount: 50,
    active: false,
    createdAt: '2024-03-01T00:00:00Z',
    updatedAt: '2024-10-01T00:00:00Z',
  },
];

export const adminHandlers = [
  // ── Users ────────────────────────────────────────────────────────────────

  http.get(`${BASE}/admin/users`, ({ request }) => {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') ?? '0', 10);
    const size = parseInt(url.searchParams.get('size') ?? '20', 10);
    const status = url.searchParams.get('status') ?? '';
    const search = (url.searchParams.get('search') ?? '').toLowerCase();

    let filtered = [...mockStore.users];
    if (status && status !== 'ALL') filtered = filtered.filter((u) => u.status === status);
    if (search)
      filtered = filtered.filter(
        (u) => u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search)
      );

    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    const pageUsers = filtered.slice(page * size, (page + 1) * size);

    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Success',
      data: {
        users: pageUsers,
        pageNo: page,
        pageSize: size,
        totalElements,
        totalPages,
        last: page >= totalPages - 1,
      },
    });
  }),

  http.get(`${BASE}/admin/users/:id`, ({ params }) => {
    const user = mockStore.users.find((u) => u.id === params['id']);
    if (!user)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'User not found' },
        { status: 404 }
      );
    return HttpResponse.json(ok(user));
  }),

  http.get(`${BASE}/admin/users/:id/orders`, ({ params }) => {
    const orders = mockStore.orders.filter((o) => o.customerInfo?.id === params['id']);
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Success',
      data: orders,
    });
  }),

  http.patch(`${BASE}/admin/users/:id/block`, async ({ params, request }) => {
    const body = (await request.json()) as { reason?: string };
    const user = mockStore.users.find((u) => u.id === params['id']);
    if (!user)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'User not found' },
        { status: 404 }
      );
    user.status = 'SUSPENDED';
    if (body.reason) (user as AdminUserApi).blockedReason = body.reason;
    return HttpResponse.json(ok(user, 'User blocked'));
  }),

  http.patch(`${BASE}/admin/users/:id/unblock`, ({ params }) => {
    const user = mockStore.users.find((u) => u.id === params['id']);
    if (!user)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'User not found' },
        { status: 404 }
      );
    user.status = 'ACTIVE';
    delete (user as AdminUserApi).blockedReason;
    return HttpResponse.json(ok(user, 'User unblocked'));
  }),

  http.patch(`${BASE}/admin/users/:id/reset`, async ({ params, request }) => {
    const body = (await request.json()) as { name?: string; email?: string; phone?: string };
    const user = mockStore.users.find((u) => u.id === params['id']);
    if (!user)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'User not found' },
        { status: 404 }
      );
    if (body.name) user.name = body.name;
    if (body.email) user.email = body.email;
    if (body.phone) user.phone = body.phone;
    return HttpResponse.json(ok(user, 'User updated'));
  }),

  http.post(`${BASE}/admin/users/:id/reset-password`, ({ params }) => {
    const user = mockStore.users.find((u) => u.id === params['id']);
    if (!user)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'User not found' },
        { status: 404 }
      );
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: `Password reset email sent to ${user.email}`,
    });
  }),

  // ── Coupons ──────────────────────────────────────────────────────────────

  http.get(`${BASE}/admin/coupons`, () => {
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Success',
      data: mockCoupons,
    });
  }),

  http.post(`${BASE}/admin/coupons`, async ({ request }) => {
    const body = (await request.json()) as Coupon;
    const newCoupon: Coupon = {
      ...body,
      id: `coup-${Date.now()}`,
      usedCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockCoupons.push(newCoupon);
    return HttpResponse.json({
      status: 'success',
      statusCode: 201,
      message: 'Coupon created',
      data: newCoupon,
    });
  }),

  http.put(`${BASE}/admin/coupons/:id`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<Coupon>;
    const idx = mockCoupons.findIndex((c) => c.id === params['id']);
    if (idx === -1)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Coupon not found' },
        { status: 404 }
      );
    mockCoupons[idx] = { ...mockCoupons[idx], ...body, updatedAt: new Date().toISOString() };
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Coupon updated',
      data: mockCoupons[idx],
    });
  }),

  // ── Product reviews ───────────────────────────────────────────────────────

  http.get(`${BASE}/admin/products/:id/reviews`, ({ params }) => {
    const product = mockStore.products.find((p) => p.id === params['id']);
    const reviews = (product?.reviews ?? []).map((r, i) => ({
      id: `review-${params['id']}-${i}`,
      userId: r.userId,
      userName: r.userName,
      rating: r.rating,
      comment: r.comment,
      reviewDate: r.reviewDate,
      flagged: false,
      verifiedPurchase: true,
    }));
    return HttpResponse.json(ok(reviews));
  }),

  http.delete(`${BASE}/admin/products/:id/reviews/:reviewId`, () => {
    return HttpResponse.json({ status: 'success', statusCode: 200, message: 'Review deleted' });
  }),

  http.patch(`${BASE}/admin/products/:id/reviews/:reviewId/flag`, async ({ params, request }) => {
    const body = (await request.json()) as { flagged: boolean };
    return HttpResponse.json(
      ok({
        id: params['reviewId'],
        userId: 'u1',
        userName: 'Demo User',
        rating: 4,
        comment: 'Sample review',
        reviewDate: new Date().toISOString(),
        flagged: body.flagged,
      })
    );
  }),
];
