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
const auth = require("../../src/middlewares/auth.middleware.js");
const { normalizeTokenVersion } = require("../../src/utils/tokenVersion.js");
const {
  SESSION_COOKIE_NAME,
  deriveCsrfToken,
} = require("../../src/config/session.js");

const SECRET = process.env.JWT_SECRET_KEY;
const sign = (payload) => jwt.sign(payload, SECRET, { expiresIn: "1h" });

let ipCounter = 0;
const nextIp = () => {
  ipCounter += 1;
  return `10.1.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
};

const getSessionToken = (res) => {
  const cookies = res.headers["set-cookie"] || [];
  const cookie = cookies.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!cookie) return null;
  return cookie.split(";")[0].slice(SESSION_COOKIE_NAME.length + 1);
};

const createRes = () => {
  const res = { statusCode: 200, body: undefined, clearedCookie: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  res.clearCookie = (name, options) => {
    res.clearedCookie = { name, options };
    return res;
  };
  return res;
};

const runAuth = async (token, user) => {
  mock.method(User, "findById", async () => user);
  const req = { cookies: token ? { [SESSION_COOKIE_NAME]: token } : {} };
  const res = createRes();
  let nextCalled = false;
  await auth(req, res, () => {
    nextCalled = true;
  });
  return { req, res, nextCalled };
};

afterEach(() => {
  mock.restoreAll();
});

test("normalizeTokenVersion trata valores ausentes o inválidos como 0", () => {
  assert.equal(normalizeTokenVersion(undefined), 0);
  assert.equal(normalizeTokenVersion(null), 0);
  assert.equal(normalizeTokenVersion("3"), 0);
  assert.equal(normalizeTokenVersion(-1), 0);
  assert.equal(normalizeTokenVersion(0), 0);
  assert.equal(normalizeTokenVersion(4), 4);
});

test("POST /registrar firma el JWT con tokenVersion 0", async () => {
  mock.method(User, "findOne", async () => null);
  mock.method(User.prototype, "save", async function save() {
    return this;
  });

  const res = await request(app)
    .post("/registrar")
    .set("X-Forwarded-For", nextIp())
    .send({
      firstname: "Leonardo",
      lastname: "Alvarez",
      username: "leo_alvarez",
      email: "leo@example.com",
      password: "Password-segura-1",
    });

  assert.equal(res.status, 200);
  const token = getSessionToken(res);
  assert.ok(token, "debe emitir cookie de sesión");
  assert.equal(jwt.verify(token, SECRET).tokenVersion, 0);
  assert.equal(res.body.csrfToken, deriveCsrfToken(token));
});

test("POST /login firma el JWT con el tokenVersion actual del usuario", async () => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    userName: "leo",
    email: "leo@example.com",
    avatarURL: null,
    password: bcrypt.hashSync("Password-segura-1", 4),
    tokenVersion: 3,
  };
  mock.method(User, "findOne", async () => user);

  const res = await request(app)
    .post("/login")
    .set("X-Forwarded-For", nextIp())
    .send({ email: "leo@example.com", password: "Password-segura-1" });

  assert.equal(res.status, 200);
  const token = getSessionToken(res);
  assert.equal(jwt.verify(token, SECRET).tokenVersion, 3);
});

test("auth acepta token con tokenVersion coincidente", async () => {
  const token = sign({ id: "u1", username: "leo", tokenVersion: 2 });
  const { req, res, nextCalled } = await runAuth(token, { tokenVersion: 2 });

  assert.equal(nextCalled, true);
  assert.equal(req.user.id, "u1");
  assert.equal(res.statusCode, 200);
});

test("auth acepta tokens viejos sin claim si el usuario está en versión 0", async () => {
  const token = sign({ id: "u1", username: "leo" });
  const { nextCalled } = await runAuth(token, { tokenVersion: 0 });

  assert.equal(nextCalled, true);
});

test("auth rechaza y limpia la cookie si tokenVersion no coincide", async () => {
  const token = sign({ id: "u1", username: "leo", tokenVersion: 0 });
  const { nextCalled, res } = await runAuth(token, { tokenVersion: 1 });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.clearedCookie.name, SESSION_COOKIE_NAME);
});

test("auth rechaza si el usuario ya no existe o el token es inválido", async () => {
  const token = sign({ id: "u1", username: "leo", tokenVersion: 0 });

  const missingUser = await runAuth(token, null);
  assert.equal(missingUser.nextCalled, false);
  assert.equal(missingUser.res.statusCode, 401);

  const invalid = await runAuth("token-invalido", { tokenVersion: 0 });
  assert.equal(invalid.nextCalled, false);
  assert.equal(invalid.res.statusCode, 401);
});

test("auth responde 403 si no hay cookie de sesión", async () => {
  const { nextCalled, res } = await runAuth(null, { tokenVersion: 0 });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});

test("POST /verificar-token rechaza y limpia la cookie si tokenVersion no coincide", async () => {
  const token = sign({
    id: new mongoose.Types.ObjectId().toString(),
    username: "leo",
    tokenVersion: 0,
  });
  mock.method(User, "findById", async () => ({
    _id: "u1",
    userName: "leo",
    email: "leo@example.com",
    avatarURL: null,
    tokenVersion: 1,
  }));

  const res = await request(app)
    .post("/verificar-token")
    .set("Cookie", [`${SESSION_COOKIE_NAME}=${token}`])
    .set("X-Forwarded-For", nextIp());

  assert.equal(res.status, 401);
  const cookies = res.headers["set-cookie"] || [];
  assert.ok(cookies.some((c) => c.startsWith(`${SESSION_COOKIE_NAME}=;`)));
});

test("POST /verificar-token devuelve el usuario si tokenVersion coincide", async () => {
  const token = sign({
    id: new mongoose.Types.ObjectId().toString(),
    username: "leo",
    tokenVersion: 0,
  });
  mock.method(User, "findById", async () => ({
    _id: "u1",
    userName: "leo",
    email: "leo@example.com",
    avatarURL: null,
    tokenVersion: 0,
  }));

  const res = await request(app)
    .post("/verificar-token")
    .set("Cookie", [`${SESSION_COOKIE_NAME}=${token}`])
    .set("X-Forwarded-For", nextIp());

  assert.equal(res.status, 200);
  assert.equal(res.body.username, "leo");
  assert.equal(res.body.csrfToken, deriveCsrfToken(token));
});

test("PATCH /usuario incrementa tokenVersion, reemite sesión e invalida la anterior", async () => {
  const userId = new mongoose.Types.ObjectId();
  let storedVersion = 0;
  const userDoc = {
    _id: userId,
    userName: "leo",
    email: "leo@example.com",
    avatarURL: null,
    password: bcrypt.hashSync("Password-actual-1", 4),
    tokenVersion: 0,
    save: async function save() {
      storedVersion = this.tokenVersion;
      return this;
    },
  };
  mock.method(User, "findById", async (id, projection) => {
    if (projection === "tokenVersion") return { tokenVersion: storedVersion };
    return userDoc;
  });
  const deleteMany = mock.method(
    PasswordResetToken,
    "deleteMany",
    async () => ({ deletedCount: 1 })
  );

  const oldToken = sign({ id: userId.toString(), username: "leo", tokenVersion: 0 });
  const res = await request(app)
    .patch("/usuario")
    .set("Cookie", [`${SESSION_COOKIE_NAME}=${oldToken}`])
    .set("X-CSRF-Token", deriveCsrfToken(oldToken))
    .set("X-Forwarded-For", nextIp())
    .send({
      currentPassword: "Password-actual-1",
      newPassword: "Password-nueva-1",
    });

  assert.equal(res.status, 200);
  assert.equal(res.body.mensaje, "Contraseña modificada con éxito");
  assert.equal(storedVersion, 1);
  assert.equal(deleteMany.mock.callCount(), 1);

  const newToken = getSessionToken(res);
  assert.ok(newToken, "debe reemitir la cookie de sesión");
  assert.notEqual(newToken, oldToken);
  assert.equal(jwt.verify(newToken, SECRET).tokenVersion, 1);
  assert.equal(res.body.csrfToken, deriveCsrfToken(newToken));

  // La sesión anterior queda invalidada y la nueva sigue funcionando.
  const oldSession = await request(app)
    .post("/verificar-token")
    .set("Cookie", [`${SESSION_COOKIE_NAME}=${oldToken}`])
    .set("X-Forwarded-For", nextIp());
  assert.equal(oldSession.status, 401);

  const newSession = await request(app)
    .post("/verificar-token")
    .set("Cookie", [`${SESSION_COOKIE_NAME}=${newToken}`])
    .set("X-Forwarded-For", nextIp());
  assert.equal(newSession.status, 200);
});
