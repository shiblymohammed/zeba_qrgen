import axios from 'axios';
import type { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('authToken');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401 errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Clear authentication data
      localStorage.removeItem('authToken');
      localStorage.removeItem('authUser');
      
      // Redirect to login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Error handling wrapper function
export interface ApiResponse<T = any> {
  data: T | null;
  error: string | null;
}

export const apiCall = async <T = any>(
  requestFn: () => Promise<any>
): Promise<ApiResponse<T>> => {
  try {
    const response = await requestFn();
    return { data: response.data, error: null };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<{ error?: { message?: string }; message?: string }>;
      
      if (axiosError.response) {
        // Server responded with error status
        const errorMessage = 
          axiosError.response.data?.error?.message ||
          axiosError.response.data?.message ||
          `Server error: ${axiosError.response.status}`;
        return { data: null, error: errorMessage };
      } else if (axiosError.request) {
        // Request made but no response
        return { data: null, error: 'Network error: Unable to reach server' };
      }
    }
    
    // Something else happened
    return { 
      data: null, 
      error: error instanceof Error ? error.message : 'An unexpected error occurred' 
    };
  }
};

export default api;
