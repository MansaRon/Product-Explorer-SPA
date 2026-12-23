import { http, HttpResponse } from 'msw';
import { BASE } from './base';
import { mockStore } from '../store';

export const wishlistHandlers = [
  http.get(`${BASE}/wishlist/:userId`, ({ params }) => {
    const items = mockStore.getWishlist(params['userId'] as string);
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Success',
      dataList: items,
    });
  }),

  http.post(`${BASE}/wishlist`, async ({ request }) => {
    const body = (await request.json()) as { userID: string; productID: string };
    const item = mockStore.addToWishlist(body.userID, body.productID);
    if (!item)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Product not found' },
        { status: 404 }
      );
    return HttpResponse.json({
      status: 'success',
      statusCode: 201,
      message: 'Added to wishlist',
      data: item,
    });
  }),

  http.delete(`${BASE}/wishlist/:userId`, async ({ params, request }) => {
    const body = (await request.json()) as { productID: string };
    mockStore.removeFromWishlist(params['userId'] as string, body.productID);
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Removed from wishlist',
      dataDelete: 'deleted',
    });
  }),
];
