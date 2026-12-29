const jwt = require("jsonwebtoken");
const {
  SESSION_COOKIE_NAME,
  getClearSessionCookieOptions,
} = require("../config/session.js");
const User = require("../models/mongoose/UsuarioModel.js");
const { normalizeTokenVersion } = require("../utils/tokenVersion.js");

const TOKEN_SECRET_KEY = process.env.JWT_SECRET_KEY;

const clearSession = (res) =>
  res.clearCookie(SESSION_COOKIE_NAME, getClearSessionCookieOptions());

const auth = async (req, res, next) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];

  if (!token) {
    return res
      .status(403)
      .json({ message: "No token, authorization denied" });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, TOKEN_SECRET_KEY);
  } catch {
    clearSession(res);
    return res.status(401).json({ message: "Token is not valid" });
  }

  try {
    // Se consulta la versión actual del usuario para poder revocar sesiones
    // (por ejemplo, después de un reset o cambio de contraseña).
    const user = await User.findById(decoded.id, "tokenVersion");
    const sessionVersion = normalizeTokenVersion(decoded.tokenVersion);
    const userVersion = normalizeTokenVersion(user?.tokenVersion);

    if (!user || sessionVersion !== userVersion) {
      clearSession(res);
      return res.status(401).json({ message: "Token is not valid" });
    }

    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(500).json({ message: "Error al validar la sesión." });
  }
};

module.exports = auth;
