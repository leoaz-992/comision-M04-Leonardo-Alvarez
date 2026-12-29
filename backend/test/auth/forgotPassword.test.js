const { test, mock, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
require("../helpers/env.js");

const app = require("../../src/app.js");
const User = require("../../src/models/mongoose/UsuarioModel.js");
const PasswordResetToken = require("../../src/models/mongoose/PasswordResetTokenModel.js");
const mailer = require("../../src/config/mailer.js");
const {
  hashResetToken,
  getResetTokenTtlMs,
} = require("../../src/utils/passwordReset.js");

const GENERIC_MESSAGE =
  "Si el email está registrado, te enviamos un enlace de recuperación.";

let ipCounter = 0;
const nextIp = () => {
  ipCounter += 1;
  return `10.2.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
};

const makeUser = () => ({
  _id: new mongoose.Types.ObjectId(),
  email: "Usuario@Example.com",
  userName: "leo",
});

const forgotRequest = (email, ip = nextIp()) =>
  request(app)
    .post("/recuperar-password")
    .set("X-Forwarded-For", ip)
    .send({ email });

afterEach(() => {
  mock.restoreAll();
});

test("email existente: responde 200 genérico, guarda solo el hash e invía el email", async () => {
  const user = makeUser();
  const order = [];
  mock.method(User, "findByEmailCaseInsensitive", async (email) => {
    order.push(`find:${email}`);
    return user;
  });
  mock.method(PasswordResetToken, "findLatestForUser", async () => null);
  mock.method(PasswordResetToken, "deleteMany", async () => {
    order.push("deleteMany");
    return { deletedCount: 0 };
  });
  let created = null;
  mock.method(PasswordResetToken, "create", async (data) => {
    order.push("create");
    created = data;
    return data;
  });
  let sent = null;
  mock.method(mailer, "sendPasswordResetEmail", async (payload) => {
    sent = payload;
    return { delivered: true };
  });

  const before = Date.now();
  const res = await forgotRequest("Usuario@Example.com");

  assert.equal(res.status, 200);
  assert.equal(res.body.message, GENERIC_MESSAGE);
  assert.equal(res.headers["cache-control"], "no-store");

  assert.deepEqual(order, [
    "find:Usuario@Example.com",
    "deleteMany",
    "create",
  ]);

  assert.ok(sent, "debe enviar el email");
  assert.equal(sent.to, user.email);
  assert.equal(sent.expiresInMinutes, 30);

  const url = new URL(sent.resetUrl);
  assert.equal(
    url.origin + url.pathname,
    "https://leoaz-992.github.io/comision-M04-Leonardo-Alvarez/"
  );
  const rawToken = url.searchParams.get("resetToken");
  assert.match(rawToken, /^[A-Za-z0-9_-]{43}$/);

  assert.equal(created.usuario, user._id);
  assert.equal(created.tokenHash, hashResetToken(rawToken));
  assert.ok(!JSON.stringify(created).includes(rawToken));
  assert.ok(created.expiresAt instanceof Date);
  assert.ok(
    created.expiresAt.getTime() >= before + getResetTokenTtlMs() - 2000 &&
      created.expiresAt.getTime() <= Date.now() + getResetTokenTtlMs() + 2000
  );
});

test("email inexistente: misma respuesta 200, sin token ni email", async () => {
  mock.method(User, "findByEmailCaseInsensitive", async () => null);
  const deleteMany = mock.method(PasswordResetToken, "deleteMany", async () => ({}));
  const create = mock.method(PasswordResetToken, "create", async () => ({}));
  const send = mock.method(mailer, "sendPasswordResetEmail", async () => ({}));

  const res = await forgotRequest("nadie@example.com");

  assert.equal(res.status, 200);
  assert.equal(res.body.message, GENERIC_MESSAGE);
  assert.equal(deleteMany.mock.callCount(), 0);
  assert.equal(create.mock.callCount(), 0);
  assert.equal(send.mock.callCount(), 0);
});

test("cooldown de 60 segundos por email: no regenera token ni reenvía dentro del plazo", async () => {
  const user = makeUser();
  mock.method(User, "findByEmailCaseInsensitive", async () => user);
  mock.method(PasswordResetToken, "findLatestForUser", async () => ({
    createdAt: new Date(Date.now() - 30_000),
  }));
  const deleteMany = mock.method(PasswordResetToken, "deleteMany", async () => ({}));
  const create = mock.method(PasswordResetToken, "create", async () => ({}));
  const send = mock.method(mailer, "sendPasswordResetEmail", async () => ({}));

  const res = await forgotRequest("usuario@example.com");

  assert.equal(res.status, 200);
  assert.equal(res.body.message, GENERIC_MESSAGE);
  assert.equal(deleteMany.mock.callCount(), 0);
  assert.equal(create.mock.callCount(), 0);
  assert.equal(send.mock.callCount(), 0);
});

test("pasado el cooldown de 60 segundos vuelve a generar y enviar", async () => {
  const user = makeUser();
  mock.method(User, "findByEmailCaseInsensitive", async () => user);
  mock.method(PasswordResetToken, "findLatestForUser", async () => ({
    createdAt: new Date(Date.now() - 61_000),
  }));
  const deleteMany = mock.method(PasswordResetToken, "deleteMany", async () => ({}));
  const create = mock.method(PasswordResetToken, "create", async () => ({}));
  const send = mock.method(mailer, "sendPasswordResetEmail", async () => ({}));

  const res = await forgotRequest("usuario@example.com");

  assert.equal(res.status, 200);
  assert.equal(deleteMany.mock.callCount(), 1);
  assert.equal(create.mock.callCount(), 1);
  assert.equal(send.mock.callCount(), 1);
});

test("un error al enviar el email no cambia la respuesta 200 ni loguea el token", async () => {
  const user = makeUser();
  mock.method(User, "findByEmailCaseInsensitive", async () => user);
  mock.method(PasswordResetToken, "findLatestForUser", async () => null);
  mock.method(PasswordResetToken, "deleteMany", async () => ({}));
  mock.method(PasswordResetToken, "create", async () => ({}));
  let rawToken = null;
  mock.method(mailer, "sendPasswordResetEmail", async ({ resetUrl }) => {
    rawToken = new URL(resetUrl).searchParams.get("resetToken");
    throw new Error("SMTP caído");
  });
  const errorLog = mock.method(console, "error", () => {});

  const res = await forgotRequest("usuario@example.com");
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(res.status, 200);
  assert.equal(res.body.message, GENERIC_MESSAGE);
  assert.ok(errorLog.mock.callCount() >= 1);
  const logged = errorLog.mock.calls
    .flatMap((call) => call.arguments)
    .map(String)
    .join(" ");
  assert.ok(rawToken);
  assert.ok(!logged.includes(rawToken), "el token no debe aparecer en logs");
});

test("un error interno de base de datos sigue respondiendo 200 genérico", async () => {
  mock.method(User, "findByEmailCaseInsensitive", async () => {
    throw new Error("DB caída");
  });
  const errorLog = mock.method(console, "error", () => {});

  const res = await forgotRequest("usuario@example.com");

  assert.equal(res.status, 200);
  assert.equal(res.body.message, GENERIC_MESSAGE);
  assert.ok(errorLog.mock.callCount() >= 1);
});

test("email inválido o ausente responde 400 y no toca la base", async () => {
  const find = mock.method(User, "findByEmailCaseInsensitive", async () => null);

  const missing = await request(app)
    .post("/recuperar-password")
    .set("X-Forwarded-For", nextIp())
    .send({});
  assert.equal(missing.status, 400);

  const invalid = await forgotRequest("no-es-un-email");
  assert.equal(invalid.status, 400);

  const tooLong = await forgotRequest(`${"a".repeat(250)}@example.com`);
  assert.equal(tooLong.status, 400);
  assert.equal(find.mock.callCount(), 0);
});

test("Origin no permitido responde 403", async () => {
  const find = mock.method(User, "findByEmailCaseInsensitive", async () => null);

  const res = await request(app)
    .post("/recuperar-password")
    .set("Origin", "https://evil.example")
    .set("X-Forwarded-For", nextIp())
    .send({ email: "usuario@example.com" });

  assert.equal(res.status, 403);
  assert.equal(find.mock.callCount(), 0);
});

test("rate limit: 6ta solicitud desde la misma IP responde 429 y otra IP sigue pasando", async () => {
  mock.method(User, "findByEmailCaseInsensitive", async () => null);
  const ip = nextIp();

  for (let i = 0; i < 5; i += 1) {
    const res = await forgotRequest(`usuario${i}@example.com`, ip);
    assert.equal(res.status, 200);
  }

  const blocked = await forgotRequest("usuario5@example.com", ip);
  assert.equal(blocked.status, 429);
  assert.match(blocked.body.message, /Demasiadas/i);

  const otherIp = await forgotRequest("usuario6@example.com", nextIp());
  assert.equal(otherIp.status, 200);
});
