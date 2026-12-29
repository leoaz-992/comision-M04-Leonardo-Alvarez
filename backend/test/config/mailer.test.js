const { test, mock, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const nodemailer = require("nodemailer");
require("../helpers/env.js");

const {
  buildPasswordResetEmail,
  sendPasswordResetEmail,
} = require("../../src/config/mailer.js");

const RESET_URL =
  "https://leoaz-992.github.io/comision-M04-Leonardo-Alvarez/?resetToken=abcDEF123_-";

const clearSmtpEnv = () => {
  for (const key of [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_SECURE",
    "SMTP_USER",
    "SMTP_PASS",
    "MAIL_FROM",
  ]) {
    delete process.env[key];
  }
};

const setSmtpEnv = () => {
  process.env.SMTP_HOST = "smtp.example.com";
  process.env.SMTP_PORT = "587";
  process.env.SMTP_SECURE = "false";
  process.env.SMTP_USER = "usuario-smtp";
  process.env.SMTP_PASS = "password-smtp";
  process.env.MAIL_FROM = "Viajapp <no-reply@example.com>";
};

afterEach(() => {
  mock.restoreAll();
  clearSmtpEnv();
});

test("buildPasswordResetEmail arma asunto, texto y HTML con enlace, expiración y aviso", () => {
  const email = buildPasswordResetEmail({
    resetUrl: RESET_URL,
    expiresInMinutes: 30,
  });

  assert.match(email.subject, /contraseña/i);
  assert.match(email.text, /https:\/\/leoaz-992\.github\.io\/comision-M04-Leonardo-Alvarez\/\?resetToken=abcDEF123_-/);
  assert.match(email.text, /30 minutos/);
  assert.match(email.text, /ignorá este mensaje/i);
  assert.match(email.html, /href="https:\/\/leoaz-992\.github\.io\/comision-M04-Leonardo-Alvarez\/\?resetToken=abcDEF123_-"/);
  assert.match(email.html, /30 minutos/);
  assert.match(email.html, /ignorá este mensaje/i);
});

test("sendPasswordResetEmail con SMTP envía el correo real con from, to y contenido", async () => {
  setSmtpEnv();
  const sendMail = mock.fn(async () => ({ messageId: "123" }));
  const createTransport = mock.method(nodemailer, "createTransport", () => ({
    sendMail,
  }));

  await sendPasswordResetEmail({
    to: "usuario@example.com",
    resetUrl: RESET_URL,
    expiresInMinutes: 30,
  });

  assert.equal(createTransport.mock.callCount(), 1);
  assert.deepEqual(createTransport.mock.calls[0].arguments[0], {
    host: "smtp.example.com",
    port: 587,
    secure: false,
    auth: { user: "usuario-smtp", pass: "password-smtp" },
  });
  assert.equal(sendMail.mock.callCount(), 1);
  const mail = sendMail.mock.calls[0].arguments[0];
  assert.equal(mail.from, "Viajapp <no-reply@example.com>");
  assert.equal(mail.to, "usuario@example.com");
  assert.match(mail.subject, /contraseña/i);
  assert.match(mail.text, /resetToken=abcDEF123_-/);
  assert.match(mail.html, /resetToken=abcDEF123_-/);
});

test("sendPasswordResetEmail con SMTP_SECURE=true configura secure", async () => {
  setSmtpEnv();
  process.env.SMTP_SECURE = "true";
  process.env.SMTP_PORT = "465";
  const createTransport = mock.method(
    nodemailer,
    "createTransport",
    () => ({ sendMail: async () => ({}) })
  );

  await sendPasswordResetEmail({
    to: "usuario@example.com",
    resetUrl: RESET_URL,
    expiresInMinutes: 30,
  });

  assert.equal(createTransport.mock.calls[0].arguments[0].secure, true);
  assert.equal(createTransport.mock.calls[0].arguments[0].port, 465);
});

test("sendPasswordResetEmail sin SMTP en desarrollo imprime el enlace en consola", async () => {
  clearSmtpEnv();
  const createTransport = mock.method(nodemailer, "createTransport", () => {
    throw new Error("no debería crear transporte sin SMTP");
  });
  const log = mock.method(console, "log", () => {});

  await sendPasswordResetEmail({
    to: "usuario@example.com",
    resetUrl: RESET_URL,
    expiresInMinutes: 30,
  });

  assert.equal(createTransport.mock.callCount(), 0);
  assert.equal(log.mock.callCount(), 1);
  assert.match(String(log.mock.calls[0].arguments[0]), /resetToken=abcDEF123_-/);
});

test("sendPasswordResetEmail sin SMTP en producción falla sin exponer el enlace", async () => {
  clearSmtpEnv();
  process.env.NODE_ENV = "production";
  try {
    await assert.rejects(
      () =>
        sendPasswordResetEmail({
          to: "usuario@example.com",
          resetUrl: RESET_URL,
          expiresInMinutes: 30,
        }),
      /SMTP no está configurado/
    );
  } finally {
    process.env.NODE_ENV = "test";
  }
});
