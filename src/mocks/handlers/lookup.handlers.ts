import { http, HttpResponse } from 'msw';
import { BASE, ok } from './base';
import { LookupValue } from '../../app/core/models/lookup';

const CATEGORIES: LookupValue[] = [
  {
    id: 'cat-1',
    type: 'CATEGORY',
    code: 'ELECTRONICS',
    label: 'Electronics',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'cat-2',
    type: 'CATEGORY',
    code: 'CLOTHING',
    label: 'Clothing',
    active: true,
    sortOrder: 2,
  },
  { id: 'cat-3', type: 'CATEGORY', code: 'BOOKS', label: 'Books', active: true, sortOrder: 3 },
  { id: 'cat-4', type: 'CATEGORY', code: 'KITCHEN', label: 'Kitchen', active: true, sortOrder: 4 },
  { id: 'cat-5', type: 'CATEGORY', code: 'SPORTS', label: 'Sports', active: true, sortOrder: 5 },
  { id: 'cat-6', type: 'CATEGORY', code: 'BEAUTY', label: 'Beauty', active: true, sortOrder: 6 },
];

const PROVINCES: LookupValue[] = [
  'Eastern Cape',
  'Free State',
  'Gauteng',
  'KwaZulu-Natal',
  'Limpopo',
  'Mpumalanga',
  'Northern Cape',
  'North West',
  'Western Cape',
].map((label, i) => ({
  id: `prov-${i + 1}`,
  type: 'PROVINCE' as const,
  code: label.toUpperCase().replace(/\s+/g, '_'),
  label,
  active: true,
  sortOrder: i + 1,
}));

const DELIVERY_OPTIONS: LookupValue[] = [
  {
    id: 'del-1',
    type: 'DELIVERY_OPTION',
    code: 'STANDARD',
    label: 'Standard Delivery',
    active: true,
    sortOrder: 1,
    metadata: {
      description: 'Delivered within 5-7 business days',
      estimatedDays: '5-7 days',
      price: 0,
    },
  },
  {
    id: 'del-2',
    type: 'DELIVERY_OPTION',
    code: 'EXPRESS',
    label: 'Express Delivery',
    active: true,
    sortOrder: 2,
    metadata: {
      description: 'Delivered within 2-3 business days',
      estimatedDays: '2-3 days',
      price: 50,
    },
  },
  {
    id: 'del-3',
    type: 'DELIVERY_OPTION',
    code: 'OVERNIGHT',
    label: 'Overnight Delivery',
    active: true,
    sortOrder: 3,
    metadata: { description: 'Delivered next business day', estimatedDays: 'Next day', price: 150 },
  },
];

const PAYMENT_METHODS: LookupValue[] = [
  {
    id: 'pay-1',
    type: 'PAYMENT_METHOD',
    code: 'CREDIT_CARD',
    label: 'Credit/Debit Card',
    active: true,
    sortOrder: 1,
    metadata: { iconType: 'card' },
  },
  {
    id: 'pay-2',
    type: 'PAYMENT_METHOD',
    code: 'EFT',
    label: 'EFT/Bank Transfer',
    active: true,
    sortOrder: 2,
    metadata: { iconType: 'eft' },
  },
  {
    id: 'pay-3',
    type: 'PAYMENT_METHOD',
    code: 'CASH_ON_DELIVERY',
    label: 'Cash on Delivery',
    active: true,
    sortOrder: 3,
    metadata: { iconType: 'cash' },
  },
];

const lookupMap: Record<string, LookupValue[]> = {
  CATEGORY: CATEGORIES,
  PROVINCE: PROVINCES,
  DELIVERY_OPTION: DELIVERY_OPTIONS,
  PAYMENT_METHOD: PAYMENT_METHODS,
};

export const lookupHandlers = [
  http.get(`${BASE}/lookup/:type`, ({ params }) => {
    const data = lookupMap[params['type'] as string] ?? [];
    return HttpResponse.json(ok(data));
  }),

  http.get(`${BASE}/admin/lookup/:type`, ({ params }) => {
    const data = lookupMap[params['type'] as string] ?? [];
    return HttpResponse.json(ok(data));
  }),

  http.post(`${BASE}/admin/lookup`, async ({ request }) => {
    const body = (await request.json()) as LookupValue;
    const newItem: LookupValue = { ...body, id: `custom-${Date.now()}` };
    if (lookupMap[body.type]) lookupMap[body.type].push(newItem);
    return HttpResponse.json(ok(newItem, 'Created'), { status: 201 });
  }),

  http.put(`${BASE}/admin/lookup/:id`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<LookupValue>;
    for (const list of Object.values(lookupMap)) {
      const idx = list.findIndex((v) => v.id === params['id']);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...body };
        return HttpResponse.json(ok(list[idx], 'Updated'));
      }
    }
    return HttpResponse.json(
      { status: 'error', statusCode: 404, message: 'Not found' },
      { status: 404 }
    );
  }),
];
