const crypto = require("crypto");
const {
  FRONTEND_PUBLIC_URL,
  normalizePublicUrl,
} = require("../config/origins.js");

const RESET_TOKEN_BYTES = 32;
const RESET_TOKEN_LENGTH = 43; // base64url sin padding de 32 bytes
const RESET_TOKEN_REGEX = new RegExp(`^[A-Za-z0-9_-]{${RESET_TOKEN_LENGTH}}$`);

const DEFAULT_TTL_MINUTES = 30;

// El token se envía en claro solo por email; en la base se guarda su hash.
const generateResetToken = () => crypto.randomBytes(RESET_TOKEN_BYTES).toString("base64url");

const hashResetToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");

const getResetTokenTtlMinutes = () => {
  const raw = process.env.PASSWORD_RESET_TTL_MINUTES;
  if (raw === undefined || raw === "") return DEFAULT_TTL_MINUTES;

  const minutes = Number(raw);
  return Number.isInteger(minutes) && minutes > 0 ? minutes : DEFAULT_TTL_MINUTES;
};

const getResetTokenTtlMs = () => getResetTokenTtlMinutes() * 60 * 1000;

// El enlace apunta a la raíz del frontend para sobrevivir a un refresh en
// GitHub Pages, conservando el subpath público si lo hubiera.
const buildResetUrl = (token, publicUrl = FRONTEND_PUBLIC_URL) => {
  const base = normalizePublicUrl(publicUrl);
  if (!base) return null;
  return `${base}/?resetToken=${encodeURIComponent(token)}`;
};

module.exports = {
  RESET_TOKEN_REGEX,
  generateResetToken,
  hashResetToken,
  getResetTokenTtlMinutes,
  getResetTokenTtlMs,
  buildResetUrl,
};
