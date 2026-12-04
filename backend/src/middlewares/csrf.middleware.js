const crypto = require("crypto");
const {
  SESSION_COOKIE_NAME,
  CSRF_HEADER_NAME,
  deriveCsrfToken,
} = require("../config/session.js");

const FRONTEND_URL = process.env.FRONTEND_URL;

const normalizeOrigin = (value) => {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
};

const ALLOWED_ORIGIN = normalizeOrigin(FRONTEND_URL);

const timingSafeEqual = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
};

// Verifica que la petición venga del frontend esperado. Los navegadores envían
// Origin en peticiones cross-site; si no hay Origin se usa Referer. Las
// peticiones sin ninguno de los dos (clientes no navegador) se dejan pasar y
// quedan cubiertas por el token CSRF cuando la ruta es autenticada.
const isAllowedOrigin = (req) => {
  if (!ALLOWED_ORIGIN) return false;

  const origin = req.get("origin");
  if (origin) return normalizeOrigin(origin) === ALLOWED_ORIGIN;

  const referer = req.get("referer");
  if (referer) return normalizeOrigin(referer) === ALLOWED_ORIGIN;

  // Sin Origin ni Referer se asume cliente no navegador; el token CSRF sigue
  // siendo obligatorio en las rutas autenticadas.
  return true;
};

const originProtection = (req, res, next) => {
  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ message: "Origen no permitido." });
  }
  return next();
};

// Debe ejecutarse después de `auth`, porque necesita la cookie de sesión.
const csrfProtection = (req, res, next) => {
  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ message: "Origen no permitido." });
  }

  const sessionToken = req.cookies?.[SESSION_COOKIE_NAME];
  const expected = deriveCsrfToken(sessionToken);
  const provided = req.get(CSRF_HEADER_NAME);

  if (!expected || !timingSafeEqual(provided, expected)) {
    return res
      .status(403)
      .json({ message: "Token CSRF ausente o inválido." });
  }

  return next();
};

module.exports = { originProtection, csrfProtection };
