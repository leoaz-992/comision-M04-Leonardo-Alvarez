const crypto = require("crypto");

// La sesión se mantiene cross-site (frontend y backend en dominios distintos),
// por eso la cookie usa SameSite=None; Secure y el prefijo __Host- (exige
// Secure, Path=/ y ningún Domain).
const SESSION_COOKIE_NAME = "__Host-token";
const CSRF_HEADER_NAME = "x-csrf-token";
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 5; // 5 horas

const getSessionCookieOptions = () => ({
  httpOnly: true,
  secure: true,
  sameSite: "none",
  partitioned: true,
  path: "/",
  maxAge: SESSION_MAX_AGE_MS,
});

const getClearSessionCookieOptions = () => ({
  httpOnly: true,
  secure: true,
  sameSite: "none",
  partitioned: true,
  path: "/",
});

// Token CSRF sin estado: HMAC del token de sesión con el secreto del JWT.
// El servidor puede recalcularlo a partir de la cookie y compararlo con la
// cabecera X-CSRF-Token. Al no depender de leer la cookie desde JS, funciona
// con la arquitectura cross-site actual.
const deriveCsrfToken = (sessionToken) => {
  const secret = process.env.JWT_SECRET_KEY;
  if (!sessionToken || !secret) return null;
  return crypto
    .createHmac("sha256", secret)
    .update(String(sessionToken))
    .digest("hex");
};

module.exports = {
  SESSION_COOKIE_NAME,
  CSRF_HEADER_NAME,
  SESSION_MAX_AGE_MS,
  getSessionCookieOptions,
  getClearSessionCookieOptions,
  deriveCsrfToken,
};
