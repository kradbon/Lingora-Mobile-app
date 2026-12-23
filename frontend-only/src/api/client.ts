import axios from 'axios';
import { API_BASE, OFFLINE_MODE } from '../config';
import { credentials } from '../credentials';

export const client = axios.create({ baseURL: API_BASE, timeout: 8000 });
client.interceptors.request.use(async config => {
  if (OFFLINE_MODE) throw new Error('OFFLINE_MODE');
  if (!__DEV__ && !/^https:\/\//i.test(API_BASE)) throw new Error('HTTPS required');
  if (!config.url?.startsWith('/') || config.url.startsWith('//')) throw new Error('Invalid API path');
  if (config.url === '/auth/me' || config.url === '/auth/logout' || config.url.startsWith('/api/')) {
    const token = await credentials.token();
    if (!token) throw new Error('Session required');
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});
