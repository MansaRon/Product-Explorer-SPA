import { http, HttpResponse } from 'msw';
import { BASE, ok } from './base';
import { mockStore } from '../store';
import { Product } from '../../app/core/models/product';

export const productsHandlers = [
  http.get(`${BASE}/products`, ({ request }) => {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') ?? '0', 10);
    const size = parseInt(url.searchParams.get('size') ?? '20', 10);
    const search = (url.searchParams.get('search') ?? '').toLowerCase();
    const category = url.searchParams.get('category') ?? '';
    const minPrice = parseFloat(url.searchParams.get('minPrice') ?? '0');
    const maxPrice = parseFloat(url.searchParams.get('maxPrice') ?? `${Number.MAX_SAFE_INTEGER}`);
    const sortBy = url.searchParams.get('sortBy') ?? '';
    const sortOrder = url.searchParams.get('sortOrder') ?? 'asc';

    let filtered = [...mockStore.products];

    if (search)
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(search) || p.description.toLowerCase().includes(search)
      );
    if (category) filtered = filtered.filter((p) => p.category === category);
    filtered = filtered.filter((p) => p.price >= minPrice && p.price <= maxPrice);

    if (sortBy === 'price')
      filtered.sort((a, b) => (sortOrder === 'asc' ? a.price - b.price : b.price - a.price));
    else if (sortBy === 'title')
      filtered.sort((a, b) =>
        sortOrder === 'asc' ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title)
      );
    else if (sortBy === 'rate')
      filtered.sort((a, b) => (sortOrder === 'asc' ? a.rate - b.rate : b.rate - a.rate));

    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / size));
    const pageItems = filtered.slice(page * size, (page + 1) * size);

    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Success',
      data: {
        products: pageItems,
        pageNo: page,
        pageSize: size,
        totalElements,
        totalPages,
        last: page >= totalPages - 1,
      },
    });
  }),

  http.get(`${BASE}/products/:id`, ({ params }) => {
    const product = mockStore.products.find((p) => p.id === params['id']);
    if (!product)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Product not found' },
        { status: 404 }
      );
    return HttpResponse.json(ok(product));
  }),

  http.post(`${BASE}/products`, async ({ request }) => {
    const formData = await request.formData();
    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      title: (formData.get('title') as string) ?? 'New Product',
      description: (formData.get('description') as string) ?? '',
      price: parseFloat((formData.get('price') as string) ?? '0'),
      category: (formData.get('category') as string) ?? 'General',
      imageUrls: ['https://picsum.photos/seed/new/400/400'],
      rate: 0,
      quantity: parseInt((formData.get('quantity') as string) ?? '0', 10),
      createdAt: new Date().toISOString(),
    };
    mockStore.products.push(newProduct);
    return HttpResponse.json(ok(newProduct, 'Product created'), { status: 201 });
  }),

  http.patch(`${BASE}/products/product/:id`, async ({ params, request }) => {
    const formData = await request.formData();
    const idx = mockStore.products.findIndex((p) => p.id === params['id']);
    if (idx === -1)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Product not found' },
        { status: 404 }
      );

    const updated: Product = { ...mockStore.products[idx] };
    if (formData.get('title')) updated.title = formData.get('title') as string;
    if (formData.get('description')) updated.description = formData.get('description') as string;
    if (formData.get('price')) updated.price = parseFloat(formData.get('price') as string);
    if (formData.get('category')) updated.category = formData.get('category') as string;
    if (formData.get('quantity'))
      updated.quantity = parseInt(formData.get('quantity') as string, 10);

    mockStore.products[idx] = updated;
    return HttpResponse.json(ok(updated, 'Product updated'));
  }),

  http.post(`${BASE}/products/:productId/reviews/:userId`, async ({ params, request }) => {
    const productId = params['productId'] as string;
    const userId = params['userId'] as string;
    const body = (await request.json()) as { userName: string; rating: number; comment?: string };

    const product = mockStore.products.find((p) => p.id === productId);
    if (!product)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Product not found' },
        { status: 404 }
      );

    if ((product.reviews ?? []).some((r) => r.userId === userId))
      return HttpResponse.json(
        { status: 'error', statusCode: 400, message: 'You have already reviewed this product.' },
        { status: 400 }
      );

    const review = {
      userId,
      userName: body.userName,
      rating: body.rating,
      comment: body.comment ?? '',
      reviewDate: new Date().toISOString(),
      hidden: false,
    };
    if (!product.reviews) product.reviews = [];
    product.reviews.push(review);

    return HttpResponse.json({
      status: '200 OK',
      statusCode: 200,
      message: 'Review added.',
      timestamp: new Date().toISOString(),
      data: review,
      reviews: null,
    });
  }),

  http.delete(`${BASE}/products/product/:id`, ({ params }) => {
    const idx = mockStore.products.findIndex((p) => p.id === params['id']);
    if (idx === -1)
      return HttpResponse.json(
        { status: 'error', statusCode: 404, message: 'Product not found' },
        { status: 404 }
      );
    mockStore.products.splice(idx, 1);
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Product deleted successfully',
    });
  }),
];
