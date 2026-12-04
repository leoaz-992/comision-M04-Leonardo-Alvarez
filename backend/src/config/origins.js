// Origen exacto del frontend, normalizado (sin path ni barra final).
// Se usa tanto para CORS como para validar Origin/Referer.
const normalizeOrigin = (value) => {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
};

const FRONTEND_ORIGIN = normalizeOrigin(process.env.FRONTEND_URL);

module.exports = { FRONTEND_ORIGIN, normalizeOrigin };
