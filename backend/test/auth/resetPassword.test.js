const { test, mock, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const request = require("supertest");
require("../helpers/env.js");

const app = require("../../src/app.js");
const User = require("../../src/models/mongoose/UsuarioModel.js");
const PasswordResetToken = require("../../src/models/mongoose/PasswordResetTokenModel.js");
const {
  SESSION_COOKIE_NAME,
  deriveCsrfToken,
} = require("../../src/config/session.js");
const {
  generateResetToken,
  hashResetToken,
} = require("../../src/utils/passwordReset.js");

const SECRET = process.env.JWT_SECRET_KEY;
const GENERIC_ERROR = "El enlace de recuperación no es válido o venció.";

let ipCounter = 0;
const nextIp = () => {
  ipCounter += 1;
  return `10.3.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
};

const resetRequest = ({ token, newPassword }, ip = nextIp()) =>
  request(app)
    .post("/restablecer-password")
    .set("X-Forwarded-For", ip)
    .send({ token, newPassword });

const getSessionToken = (res) => {
  const cookies = res.headers["set-cookie"] || [];
  const cookie = cookies.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!cookie) return null;
  return cookie.split(";")[0].slice(SESSION_COOKIE_NAME.length + 1);
};

afterEach(() => {
  mock.restoreAll();
});

test("token válido: actualiza contraseña con bcrypt 12, incrementa tokenVersion, borra tokens y limpia sesión", async () => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    userName: "leo",
    email: "leo@example.com",
    avatarURL: null,
    password: bcrypt.hashSync("Password-vieja-1", 4),
    tokenVersion: 2,
    save: async function save() {
      return this;
    },
  };
  let saveCount = 0;
  const originalSave = user.save;
  user.save = async function save() {
    saveCount += 1;
    return originalSave.call(this);
  };

  const rawToken = generateResetToken();
  let capturedClaim = null;
  let claimed = false;
  mock.method(PasswordResetToken, "findOneAndUpdate", async (filter, update) => {
    capturedClaim = { filter, update };
    if (claimed) return null;
    claimed = true;
    return { _id: new mongoose.Types.ObjectId(), usuario: user._id };
  });
  const deleteMany = mock.method(
    PasswordResetToken,
    "deleteMany",
    async () => ({ deletedCount: 1 })
  );
  mock.method(User, "findById", async (id, projection) => {
    if (projection === "tokenVersion") {
      return { tokenVersion: user.tokenVersion };
    }
    return user;
  });
  mock.method(User, "findOne", async () => user);

  const oldToken = jwt.sign(
    { id: user._id.toString(), username: user.userName, tokenVersion: 2 },
    SECRET,
    { expiresIn: "1h" }
  );

  const res = await resetRequest({
    token: rawToken,
    newPassword: "Password-nueva-1",
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.message, "Contraseña actualizada correctamente.");

  // Claim atómico con hash, no usado, no vencido.
  assert.equal(capturedClaim.filter.tokenHash, hashResetToken(rawToken));
  assert.equal(capturedClaim.filter.usedAt, null);
  assert.ok(capturedClaim.filter.expiresAt.$gt instanceof Date);
  assert.ok(capturedClaim.update.usedAt instanceof Date);
  assert.ok(!JSON.stringify(capturedClaim).includes(rawToken));

  // Contraseña nueva con bcrypt 12 y tokenVersion incrementado.
  assert.equal(saveCount, 1);
  assert.match(user.password, /^\$2[aby]\$12\$/);
  assert.equal(await bcrypt.compare("Password-nueva-1", user.password), true);
  assert.equal(user.tokenVersion, 3);
  assert.equal(deleteMany.mock.callCount(), 1);
  assert.deepEqual(deleteMany.mock.calls[0].arguments[0], {
    usuario: user._id,
  });

  // Cookie de sesión limpiada y almacenamiento del origen borrado.
  const cookies = res.headers["set-cookie"] || [];
  const cleared = cookies.find((c) =>
    c.startsWith(`${SESSION_COOKIE_NAME}=;`)
  );
  assert.ok(cleared, "debe limpiar la cookie de sesión");
  assert.match(cleared, /HttpOnly/i);
  assert.match(cleared, /Secure/i);
  assert.match(cleared, /SameSite=None/i);
  assert.match(cleared, /Partitioned/i);
  assert.match(res.headers["clear-site-data"], /"cookies"/);

  // La sesión anterior queda invalidada.
  const oldSession = await request(app)
    .post("/verificar-token")
    .set("Cookie", [`${SESSION_COOKIE_NAME}=${oldToken}`])
    .set("X-Forwarded-For", nextIp());
  assert.equal(oldSession.status, 401);

  // Y puede iniciar sesión con la contraseña nueva.
  const login = await request(app)
    .post("/login")
    .set("X-Forwarded-For", nextIp())
    .send({ email: user.email, password: "Password-nueva-1" });
  assert.equal(login.status, 200);
  const newSessionToken = getSessionToken(login);
  assert.equal(jwt.verify(newSessionToken, SECRET).tokenVersion, 3);
});

test("dos usos concurrentes del mismo token: solo uno gana", async () => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    password: "hash-viejo",
    tokenVersion: 0,
    save: async function save() {
      return this;
    },
  };
  let claimed = false;
  mock.method(PasswordResetToken, "findOneAndUpdate", async () => {
    if (claimed) return null;
    claimed = true;
    return { _id: new mongoose.Types.ObjectId(), usuario: user._id };
  });
  mock.method(PasswordResetToken, "deleteMany", async () => ({}));
  mock.method(User, "findById", async () => user);

  const token = generateResetToken();
  const [first, second] = await Promise.all([
    resetRequest({ token, newPassword: "Password-nueva-1" }),
    resetRequest({ token, newPassword: "Password-nueva-2" }),
  ]);

  const statuses = [first.status, second.status].sort();
  assert.deepEqual(statuses, [200, 400]);
  const rejected = first.status === 400 ? first : second;
  assert.equal(rejected.body.message, GENERIC_ERROR);
});

test("token inexistente, vencido o ya usado: 400 genérico sin tocar usuario", async () => {
  const claim = mock.method(
    PasswordResetToken,
    "findOneAndUpdate",
    async () => null
  );
  const findUser = mock.method(User, "findById", async () => null);

  const res = await resetRequest({
    token: generateResetToken(),
    newPassword: "Password-nueva-1",
  });

  assert.equal(res.status, 400);
  assert.equal(res.body.message, GENERIC_ERROR);
  assert.equal(claim.mock.callCount(), 1);
  assert.equal(findUser.mock.callCount(), 0);
});

test("token con formato inválido o ausente: 400 y no reclama nada", async () => {
  const claim = mock.method(
    PasswordResetToken,
    "findOneAndUpdate",
    async () => null
  );

  const badFormat = await resetRequest({
    token: "no-es-un-token",
    newPassword: "Password-nueva-1",
  });
  assert.equal(badFormat.status, 400);

  const missing = await resetRequest({ newPassword: "Password-nueva-1" });
  assert.equal(missing.status, 400);

  assert.equal(claim.mock.callCount(), 0);
});

test("contraseña débil, larga o ausente: 400 y no reclama el token", async () => {
  const claim = mock.method(
    PasswordResetToken,
    "findOneAndUpdate",
    async () => null
  );
  const token = generateResetToken();

  const short = await resetRequest({ token, newPassword: "corta" });
  assert.equal(short.status, 400);

  const tooLong = await resetRequest({
    token,
    newPassword: "a".repeat(73),
  });
  assert.equal(tooLong.status, 400);

  const missing = await resetRequest({ token });
  assert.equal(missing.status, 400);

  assert.equal(claim.mock.callCount(), 0);
});

test("usuario inexistente para un token reclamado: 400 genérico", async () => {
  mock.method(PasswordResetToken, "findOneAndUpdate", async () => ({
    _id: new mongoose.Types.ObjectId(),
    usuario: new mongoose.Types.ObjectId(),
  }));
  mock.method(User, "findById", async () => null);

  const res = await resetRequest({
    token: generateResetToken(),
    newPassword: "Password-nueva-1",
  });

  assert.equal(res.status, 400);
  assert.equal(res.body.message, GENERIC_ERROR);
});

test("Origin no permitido responde 403", async () => {
  const claim = mock.method(
    PasswordResetToken,
    "findOneAndUpdate",
    async () => null
  );

  const res = await request(app)
    .post("/restablecer-password")
    .set("Origin", "https://evil.example")
    .set("X-Forwarded-For", nextIp())
    .send({ token: generateResetToken(), newPassword: "Password-nueva-1" });

  assert.equal(res.status, 403);
  assert.equal(claim.mock.callCount(), 0);
});

test("rate limit: 11mo intento desde la misma IP responde 429", async () => {
  mock.method(PasswordResetToken, "findOneAndUpdate", async () => null);
  const ip = nextIp();
  const token = generateResetToken();

  for (let i = 0; i < 10; i += 1) {
    const res = await resetRequest(
      { token, newPassword: "Password-nueva-1" },
      ip
    );
    assert.equal(res.status, 400);
  }

  const blocked = await resetRequest(
    { token, newPassword: "Password-nueva-1" },
    ip
  );
  assert.equal(blocked.status, 429);

  const otherIp = await resetRequest(
    { token, newPassword: "Password-nueva-1" },
    nextIp()
  );
  assert.equal(otherIp.status, 400);
});
