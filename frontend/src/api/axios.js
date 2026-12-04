import axios from "axios";

export const API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

const baseURL = API_URL.replace(/\/$/, "");

// Token CSRF en memoria. Se obtiene en login/registro/verificación y se envía
// en la cabecera X-CSRF-Token de cada petición mutante.
let csrfToken = null;
let csrfRefreshPromise = null;

export const setCsrfToken = (token) => {
  csrfToken = token || null;
};

export const getCsrfToken = () => csrfToken;

// Pide un token nuevo usando la cookie de sesión (HttpOnly). Se usa cuando el
// backend responde 403 por un token CSRF vencido, por ejemplo si la sesión se
// renovó en otra pestaña.
export const refreshCsrfToken = () => {
  if (!csrfRefreshPromise) {
    csrfRefreshPromise = axios
      .post(`${baseURL}/verificar-token`, null, { withCredentials: true })
      .then((res) => {
        const token = res.data?.csrfToken || null;
        setCsrfToken(token);
        return token;
      })
      .catch(() => {
        setCsrfToken(null);
        return null;
      })
      .finally(() => {
        csrfRefreshPromise = null;
      });
  }

  return csrfRefreshPromise;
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

// Reintenta una vez la petición mutante si falló por CSRF, tras refrescar el
// token. El flag evita bucles y nunca se reintenta dos veces la misma request.
instance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response, config } = error;
    const isCsrfError =
      response?.status === 403 &&
      typeof response.data?.message === "string" &&
      response.data.message.includes("CSRF");

    if (isCsrfError && config && !config._csrfRetry) {
      const token = await refreshCsrfToken();

      if (token) {
        config._csrfRetry = true;
        config.headers = { ...config.headers, "X-CSRF-Token": token };
        return instance(config);
      }
    }

    return Promise.reject(error);
  }
);

// Las imágenes subidas se guardan como rutas relativas ("/uploads/...").
export const resolveImageUrl = (reference) => {
  if (!reference) return "";
  if (reference.startsWith("/uploads/")) return `${baseURL}${reference}`;
  return reference;
};

export default instance;
