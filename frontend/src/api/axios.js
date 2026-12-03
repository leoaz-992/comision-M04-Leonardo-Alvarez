import axios from "axios";

export const API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

const baseURL = API_URL.replace(/\/$/, "");

const instance = axios.create({
  baseURL,
  withCredentials: true,
});

// Las imágenes subidas se guardan como rutas relativas ("/uploads/...").
export const resolveImageUrl = (reference) => {
  if (!reference) return "";
  if (reference.startsWith("/uploads/")) return `${baseURL}${reference}`;
  return reference;
};

export default instance;
