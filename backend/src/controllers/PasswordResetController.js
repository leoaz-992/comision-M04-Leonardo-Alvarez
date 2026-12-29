const bcrypt = require("bcryptjs");
const User = require("../models/mongoose/UsuarioModel.js");
const PasswordResetToken = require("../models/mongoose/PasswordResetTokenModel.js");
const mailer = require("../config/mailer.js");
const {
  SESSION_COOKIE_NAME,
  getClearSessionCookieOptions,
} = require("../config/session.js");
const { normalizeTokenVersion } = require("../utils/tokenVersion.js");
const {
  generateResetToken,
  hashResetToken,
  getResetTokenTtlMinutes,
  getResetTokenTtlMs,
  buildResetUrl,
} = require("../utils/passwordReset.js");

const FORGOT_PASSWORD_MESSAGE =
  "Si el email está registrado, te enviamos un enlace de recuperación.";
const RESET_PASSWORD_MESSAGE = "Contraseña actualizada correctamente.";
const INVALID_RESET_TOKEN_MESSAGE =
  "El enlace de recuperación no es válido o venció.";
const RESET_COOLDOWN_MS = 60 * 1000;

const PasswordResetController = {};

PasswordResetController.forgotPassword = async (req, res) => {
  const { email } = req.body;

  // La respuesta es siempre genérica para no filtrar qué cuentas existen.
  try {
    const user = await User.findByEmailCaseInsensitive(email);

    if (user) {
      const latestToken = await PasswordResetToken.findLatestForUser(user._id);
      const now = Date.now();
      const withinCooldown =
        latestToken?.createdAt &&
        now - new Date(latestToken.createdAt).getTime() < RESET_COOLDOWN_MS;

      if (!withinCooldown) {
        // Solo puede haber un token vigente por usuario.
        await PasswordResetToken.deleteMany({ usuario: user._id });

        const rawToken = generateResetToken();
        const expiresInMinutes = getResetTokenTtlMinutes();

        await PasswordResetToken.create({
          usuario: user._id,
          tokenHash: hashResetToken(rawToken),
          expiresAt: new Date(now + getResetTokenTtlMs()),
        });

        const resetUrl = buildResetUrl(rawToken);
        if (resetUrl) {
          // Se envía sin bloquear la respuesta y sin loguear el token.
          Promise.resolve(
            mailer.sendPasswordResetEmail({
              to: user.email,
              resetUrl,
              expiresInMinutes,
            })
          ).catch(() => {
            console.error(
              "[password-reset] No se pudo enviar el email de recuperación."
            );
          });
        }
      }
    }
  } catch {
    // Un fallo interno tampoco debe revelar si el email existe.
    console.error(
      "[password-reset] Error al procesar la solicitud de recuperación."
    );
  }

  return res.status(200).json({ message: FORGOT_PASSWORD_MESSAGE });
};

PasswordResetController.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    const now = new Date();

    // Se reclama el token con una única operación atómica: solo un request
    // puede pasar de usedAt=null a usedAt=now, y solo si no venció.
    const resetToken = await PasswordResetToken.findOneAndUpdate(
      {
        tokenHash: hashResetToken(token),
        usedAt: null,
        expiresAt: { $gt: now },
      },
      { usedAt: now }
    );

    if (!resetToken) {
      return res.status(400).json({ message: INVALID_RESET_TOKEN_MESSAGE });
    }

    const user = await User.findById(resetToken.usuario);
    if (!user) {
      return res.status(400).json({ message: INVALID_RESET_TOKEN_MESSAGE });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    // Invalida todas las sesiones abiertas (incluidas las del atacante).
    user.tokenVersion = normalizeTokenVersion(user.tokenVersion) + 1;
    await user.save();

    // Ningún otro enlace de recuperación pendiente sigue siendo válido.
    await PasswordResetToken.deleteMany({ usuario: user._id });

    res.clearCookie(SESSION_COOKIE_NAME, getClearSessionCookieOptions());
    res.setHeader("Clear-Site-Data", '"cookies", "storage", "cache"');

    return res.status(200).json({ message: RESET_PASSWORD_MESSAGE });
  } catch {
    console.error("[password-reset] Error al restablecer la contraseña.");
    return res.status(500).json({ message: "Ocurrió un error interno." });
  }
};

module.exports = PasswordResetController;
