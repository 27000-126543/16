import { api } from './request';
import type { User, UserRole } from '@/types';

export interface LoginResponse {
  token: string;
  user: User;
}

export async function login(params: {
  name: string;
  password: string;
  role?: UserRole;
}): Promise<LoginResponse> {
  return api.post<LoginResponse>('/auth/login', params, { skipAuth: true });
}

export async function getMe(): Promise<User> {
  return api.get<User>('/auth/me');
}
