import axios, { AxiosRequestConfig, InternalAxiosRequestConfig } from "axios";

const API_BASE = "/api";

const instance = axios.create({
  baseURL: API_BASE,
});

// Request interceptor to add Authorization header
instance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem("promos_pro_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      // Potentially clear token and redirect to login if session expired
      // localStorage.removeItem("promos_pro_token");
      // window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const api = {
  get: async (url: string, config?: AxiosRequestConfig) => {
    const res = await instance.get(url, config);
    return res.data;
  },
  post: async (url: string, data?: any, config?: AxiosRequestConfig) => {
    const res = await instance.post(url, data, config);
    return res.data;
  },
  put: async (url: string, data?: any, config?: AxiosRequestConfig) => {
    const res = await instance.put(url, data, config);
    return res.data;
  },
  delete: async (url: string, config?: AxiosRequestConfig) => {
    const res = await instance.delete(url, config);
    return res.data;
  }
};

export default api;
