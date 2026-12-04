const rateLimit = require("express-rate-limit");

// Los límites son por IP. Detrás de un proxy inverso hay que configurar
// TRUST_PROXY para que req.ip sea la IP real del cliente.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  // Solo cuentan los intentos fallidos (401/400): un login correcto no gasta
  // cupo y un usuario legítimo puede seguir entrando.
  skipSuccessfulRequests: true,
  message: {
    message: "Demasiados intentos. Probá de nuevo en unos minutos.",
  },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message: "Demasiados registros desde esta IP. Probá más tarde.",
  },
});

// Límite general para la API. No se aplica a /uploads (las imágenes se sirven
// antes de este middleware).
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    mensaje: "Demasiadas peticiones. Probá de nuevo más tarde.",
  },
});

module.exports = { authLimiter, registerLimiter, apiLimiter };
