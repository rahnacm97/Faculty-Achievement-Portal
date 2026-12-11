import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const publicApi = axios.create({
  baseURL: `${BASE_URL}/public`,
});

export const facultyApi = axios.create({
  baseURL: `${BASE_URL}/faculty`,
});

facultyApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('fap_session_token');
  if (token) {
    config.headers['X-Session-Token'] = token;
  }
  return config;
});

export const adminApi = axios.create({
  baseURL: `${BASE_URL}/admin`,
});

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('fap_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiBaseUrl() {
  return BASE_URL;
}

