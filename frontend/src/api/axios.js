import axios from "axios";

export const API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

const baseURL = API_URL.replace(/\/$/, "");

// Token CSRF en memoria. Se obtiene en login/registro/verificación y se envía
// en la cabecera X-CSRF-Token de cada petición mutante.
let csrfToken = null;

export const setCsrfToken = (token) => {
  csrfToken = token || null;
};

const instance = axios.create({
  baseURL,
  withCredentials: true,
});

instance.interceptors.request.use((config) => {
  const method = (config.method || "get").toLowerCase();
  const isMutating = ["post", "put", "patch", "delete"].includes(method);

  if (csrfToken && isMutating) {
    config.headers = config.headers || {};
    config.headers["X-CSRF-Token"] = csrfToken;
  }

  return config;
});

// Las imágenes subidas se guardan como rutas relativas ("/uploads/...").
export const resolveImageUrl = (reference) => {
  if (!reference) return "";
  if (reference.startsWith("/uploads/")) return `${baseURL}${reference}`;
  return reference;
};

export default instance;
