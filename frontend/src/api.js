import axios from "axios";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: { "X-Sweety": "1" },
  timeout: 10000,
});
export const message = (e) =>
  e.response?.data?.message || "Unable to connect. Please try again.";
