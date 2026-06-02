import axios from "axios";

// In dev: Vite proxy forwards /api → http://localhost:5000
// In prod: set VITE_API_URL to your Render backend URL
const BASE = import.meta.env.VITE_API_URL || "";

const api = axios.create({
  baseURL: BASE,
  withCredentials: true,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem("rf_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem("rf_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;
