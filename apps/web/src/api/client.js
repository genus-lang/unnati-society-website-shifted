import axios from 'axios';
import { toast } from 'sonner';

// Clean base URL: strip any trailing slash or trailing '/api' from VITE_API_URL
// This ensures that endpoints starting with '/api/...' never result in '/api/api/...'
// regardless of whether VITE_API_URL is "https://domain.com/api" or "https://domain.com"
const RAW_URL = import.meta.env.VITE_API_URL || '';
const API_URL = RAW_URL.trim().replace(/\/+$/, '').replace(/\/api$/, '');

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach Firebase token if available and handle FormData
apiClient.interceptors.request.use(
  async (config) => {
    // When sending FormData, remove default Content-Type header so browser automatically
    // appends multipart/form-data WITH the generated boundary string
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    try {
      // If you are using Firebase auth in web as well:
      // const token = await auth.currentUser?.getIdToken();
      // if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch (error) {
      console.error('Failed to get auth token', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Global Error Handling
apiClient.interceptors.response.use(
  (response) => {
    // If the backend returned a unified { success, data } object, unwrap it
    if (response.data && typeof response.data === 'object' && 'success' in response.data && 'data' in response.data) {
      return response.data.data;
    }
    return response.data;
  },
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        toast.error('Session expired. Please log in again.');
      } else if (error.response.status >= 500) {
        const message = error.response.data?.message || 'Server error. Please try again later.';
        toast.error(message);
      }
    } else if (error.request) {
      toast.error('Network error. Please check your connection.');
    }
    return Promise.reject(error);
  }
);
