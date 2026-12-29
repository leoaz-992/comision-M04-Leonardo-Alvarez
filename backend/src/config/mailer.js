const nodemailer = require("nodemailer");

const SMTP_REQUIRED_VARS = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "MAIL_FROM",
];

const isSmtpConfigured = () =>
  SMTP_REQUIRED_VARS.every((key) => Boolean(process.env[key]));

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const buildPasswordResetEmail = ({ resetUrl, expiresInMinutes }) => {
  const subject = "Recuperá tu contraseña de Viajapp";
  const text = [
    "Recibimos una solicitud para restablecer la contraseña de tu cuenta de Viajapp.",
    "",
    `Abrí este enlace para crear una nueva contraseña (vence en ${expiresInMinutes} minutos y se puede usar una sola vez):`,
    resetUrl,
    "",
    "Si no fuiste vos, ignorá este mensaje: tu contraseña no va a cambiar.",
    "",
    "Viajapp",
  ].join("\n");

  const safeUrl = escapeHtml(resetUrl);
  const html = `<!doctype html>
<html lang="es">
  <body style="font-family: Arial, sans-serif; color: #222; line-height: 1.5;">
    <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta de Viajapp.</p>
    <p>Abrí este enlace para crear una nueva contraseña (vence en ${expiresInMinutes} minutos y se puede usar una sola vez):</p>
    <p><a href="${safeUrl}">Restablecer mi contraseña</a></p>
    <p>Si el botón no funciona, copiá y pegá este enlace en tu navegador:</p>
    <p>${safeUrl}</p>
    <p>Si no fuiste vos, ignorá este mensaje: tu contraseña no va a cambiar.</p>
    <p>Viajapp</p>
  </body>
</html>`;

  return { subject, text, html };
};

// Envía el email de recuperación. Sin SMTP en desarrollo se imprime el enlace
// en consola para poder probar el flujo; en producción el arranque ya exige
// SMTP, así que llegar acá sin configuración es un error.
const sendPasswordResetEmail = async ({ to, resetUrl, expiresInMinutes }) => {
  const { subject, text, html } = buildPasswordResetEmail({
    resetUrl,
    expiresInMinutes,
  });

  if (!isSmtpConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP no está configurado.");
    }

    console.log(
      `[mailer] SMTP no configurado. Enlace de recuperación para ${to}: ${resetUrl} (vence en ${expiresInMinutes} minutos)`
    );
    return { delivered: false };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true };
};

module.exports = {
  buildPasswordResetEmail,
  sendPasswordResetEmail,
  isSmtpConfigured,
};
