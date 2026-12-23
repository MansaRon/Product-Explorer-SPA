export const BASE = 'http://localhost:8080/api/v1';

export function ok<T>(data: T, message = 'Success') {
  return { status: 'success', statusCode: 200, message, data };
}

export function paged<T>(items: T[], page: number, size: number) {
  const totalElements = items.length;
  const totalPages = Math.ceil(totalElements / size);
  const start = page * size;
  const pageItems = items.slice(start, start + size);
  return {
    status: 'success',
    statusCode: 200,
    message: 'Success',
    data: {
      products: pageItems,
      orders: pageItems,
      users: pageItems,
      coupons: pageItems,
      pageNo: page,
      pageSize: size,
      totalElements,
      totalPages,
      last: page >= totalPages - 1,
    },
  };
}
