import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('ras_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only dispatch auth-expired event on 401; never wipe IndexedDB offline queue
    if (error.response && error.response.status === 401) {
      const isLoginCall = error.config?.url?.includes('/auth/login');
      if (!isLoginCall) {
        window.dispatchEvent(new CustomEvent('ras:auth-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
export { API_BASE_URL };
