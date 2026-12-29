// Origen exacto del frontend, normalizado (sin path ni barra final).
// Se usa tanto para CORS como para validar Origin/Referer.
const normalizeOrigin = (value) => {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.origin;
  } catch {
    return null;
  }
};

// URL pública completa del frontend (puede incluir subpath, por ejemplo
// GitHub Pages). Se usa para construir enlaces que el usuario abre en el
// navegador, como el de recuperación de contraseña.
const normalizePublicUrl = (value) => {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    url.search = "";
    url.hash = "";
    const pathname = url.pathname.replace(/\/+$/, "");
    return `${url.origin}${pathname}`;
  } catch {
    return null;
  }
};

const FRONTEND_ORIGIN = normalizeOrigin(process.env.FRONTEND_URL);
const FRONTEND_PUBLIC_URL = normalizePublicUrl(process.env.FRONTEND_URL);

module.exports = {
  FRONTEND_ORIGIN,
  FRONTEND_PUBLIC_URL,
  normalizeOrigin,
  normalizePublicUrl,
};
