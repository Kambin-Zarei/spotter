import axios from 'axios';
import { redirect } from '../lib/navigate.ts';

let accessToken: string | null;

const setAccessToken = (token: string | null) => {
  accessToken = token;
};

const client = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
});
client.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let isRefreshing = false;
client.interceptors.response.use(null, async (error) => {
  if (error.response?.status == 401) {
    if (isRefreshing) {
      redirect('/login');
      return Promise.reject(error);
    }
    isRefreshing = true;
    try {
      const res = await client.post('/auth/refresh');
      accessToken = res.data.access_token;
      error.config.headers['Authorization'] = `Bearer ${accessToken}`;
      if (error.config.url != '/auth/refresh') {
        return client(error.config);
      }
    } catch {
      accessToken = null;
      redirect('/login');
    } finally {
      isRefreshing = false;
    }
  }

  return Promise.reject(error);
});

export { accessToken, client, setAccessToken };
