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
  const isRefresh = config.url === '/auth/refresh';
  const cookieName = `csrf_${isRefresh ? 'refresh' : 'access'}_token`;
  const csrfToken = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${cookieName}=`))
    ?.split('=')[1];
  if (csrfToken) {
    config.headers['X-CSRF-TOKEN'] = csrfToken;
  }
  return config;
});

let isRefreshing = false;
let refreshQueue: ((token: string) => void)[] = [];
let refreshRejects: ((err: unknown) => void)[] = [];

function drainQueue(token: string) {
  refreshQueue.forEach((resolve) => resolve(token));
  refreshQueue = [];
}

function rejectQueue(err: unknown) {
  refreshRejects.forEach((reject) => reject(err));
  refreshRejects = [];
}

client.interceptors.response.use(null, async (error) => {
  if (error.response?.status === 401) {
    if (error.config.url === '/auth/refresh') {
      accessToken = null;
      refreshQueue = [];
      redirect('/login');
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        refreshQueue.push((token: string) => {
          error.config.headers['Authorization'] = `Bearer ${token}`;
          resolve(client(error.config));
        });
        refreshRejects.push(reject);
      });
    }

    isRefreshing = true;
    try {
      const res = await client.post('/auth/refresh');
      accessToken = res.data.access_token;
      drainQueue(accessToken!);
      error.config.headers['Authorization'] = `Bearer ${accessToken}`;
      return client(error.config);
    } catch (err) {
      accessToken = null;
      refreshQueue = [];
      rejectQueue(err);
      redirect('/login');
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }

  return Promise.reject(error);
});

export { accessToken, client, setAccessToken };
