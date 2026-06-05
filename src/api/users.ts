import { get, put } from './client';
import type { User, WarningItem } from '../types';

export function getWarnings(params?: Record<string, unknown>): Promise<WarningItem[]> {
  return get<WarningItem[]>('/users/warnings', { params });
}

export function markWarningRead(id: string): Promise<WarningItem> {
  return put<WarningItem>(`/users/warnings/${id}/read`);
}

export function getUser(id: string): Promise<User> {
  return get<User>(`/users/${id}`);
}

export function getUsers(params?: Record<string, unknown>): Promise<User[]> {
  return get<User[]>('/users', { params });
}

export default {
  getWarnings,
  markWarningRead,
  getUser,
  getUsers,
};
