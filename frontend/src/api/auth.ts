import { client } from './client.ts';

export interface AuthData {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
}

export async function register(data: AuthData): Promise<AuthResponse> {
  const res = await client.post('/auth/register', data);
  return res.data;
}

export async function login(data: AuthData): Promise<AuthResponse> {
  const res = await client.post('/auth/login', data);
  return res.data;
}
