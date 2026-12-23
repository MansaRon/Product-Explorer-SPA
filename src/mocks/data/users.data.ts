import { User } from '../../app/core/models/user';

export interface MockCredential {
  email: string;
  password: string;
  user: User;
}

export const MOCK_CREDENTIALS: MockCredential[] = [
  {
    email: 'user@demo.com',
    password: 'password123',
    user: {
      id: 'mock-user-001',
      name: 'Demo User',
      email: 'user@demo.com',
      phone: '0821234567',
      accessToken: 'mock-access-token-user',
      refreshToken: 'mock-refresh-token-user',
      status: 'ACTIVE',
      roles: ['ROLE_USER'],
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-10-01T10:00:00Z',
    },
  },
  {
    email: 'admin@demo.com',
    password: 'admin123',
    user: {
      id: 'mock-admin-001',
      name: 'Demo Admin',
      email: 'admin@demo.com',
      phone: '0829876543',
      accessToken: 'mock-access-token-admin',
      refreshToken: 'mock-refresh-token-admin',
      status: 'ACTIVE',
      roles: ['ROLE_USER', 'ROLE_ADMIN'],
      createdAt: '2023-06-01T10:00:00Z',
      updatedAt: '2024-10-01T10:00:00Z',
    },
  },
];

export const MOCK_ADMIN_USERS = [
  {
    id: 'mock-user-001',
    name: 'Demo User',
    email: 'user@demo.com',
    phone: '0821234567',
    status: 'ACTIVE' as const,
    roles: ['ROLE_USER'],
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: 'mock-admin-001',
    name: 'Demo Admin',
    email: 'admin@demo.com',
    phone: '0829876543',
    status: 'ACTIVE' as const,
    roles: ['ROLE_USER', 'ROLE_ADMIN'],
    createdAt: '2023-06-01T10:00:00Z',
  },
  {
    id: 'mock-user-002',
    name: 'Thandiwe Nkosi',
    email: 'thandiwe@example.com',
    phone: '0731112222',
    status: 'ACTIVE' as const,
    roles: ['ROLE_USER'],
    createdAt: '2024-02-10T08:00:00Z',
  },
  {
    id: 'mock-user-003',
    name: 'Sipho Dlamini',
    email: 'sipho@example.com',
    phone: '0763334444',
    status: 'SUSPENDED' as const,
    roles: ['ROLE_USER'],
    createdAt: '2024-03-05T08:00:00Z',
    blockedReason: 'Violation of terms of service',
  },
  {
    id: 'mock-user-004',
    name: 'Lerato Molefe',
    email: 'lerato@example.com',
    phone: '0845556666',
    status: 'AWAITING_CONFIRMATION' as const,
    roles: ['ROLE_USER'],
    createdAt: '2024-11-01T08:00:00Z',
  },
];
