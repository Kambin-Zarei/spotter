import axios from 'axios';
import { redirect } from '../lib/navigate.ts';

const client = axios.create({
  baseURL: '/api',
  timeout: 10000,
});
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(null, (error) => {
  if (error.response?.status == 401) {
    localStorage.removeItem('access_token');
    window.dispatchEvent(new Event('storage'));
    redirect('/login');
  }

  return Promise.reject(error);
});

export default client;
