import { http, HttpResponse } from 'msw';
import { BASE } from './base';
import { MOCK_CREDENTIALS } from '../data/users.data';

export const authHandlers = [
  http.post(`${BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    const match = MOCK_CREDENTIALS.find(
      (c) => c.email === body?.email && c.password === body?.password
    );
    if (!match) {
      return HttpResponse.json(
        { status: 'error', statusCode: 401, message: 'Invalid email or password' },
        { status: 401 }
      );
    }
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Login successful',
      data: match.user,
    });
  }),

  http.post(`${BASE}/auth/register`, async () => {
    return HttpResponse.json({
      status: 'success',
      statusCode: 201,
      message: 'Registration successful. Please verify your phone number.',
      data: null,
    });
  }),

  http.post(`${BASE}/auth/confirm/:phone/:otp`, () => {
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Phone confirmed',
      data: null,
    });
  }),

  http.post(`${BASE}/auth/refresh`, async ({ request }) => {
    const body = (await request.json()) as { refreshToken?: string };
    const match = MOCK_CREDENTIALS.find((c) => c.user.refreshToken === body?.refreshToken);
    if (!match) {
      return HttpResponse.json(
        { status: 'error', statusCode: 401, message: 'Invalid refresh token' },
        { status: 401 }
      );
    }
    return HttpResponse.json({
      status: 'success',
      statusCode: 200,
      message: 'Token refreshed',
      data: { accessToken: match.user.accessToken },
    });
  }),
];
