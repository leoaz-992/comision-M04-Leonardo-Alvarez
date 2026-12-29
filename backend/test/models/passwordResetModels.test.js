const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
require("../helpers/env.js");

const PasswordResetToken = require("../../src/models/mongoose/PasswordResetTokenModel.js");
const User = require("../../src/models/mongoose/UsuarioModel.js");

test("PasswordResetTokenModel define los campos y defaults esperados", () => {
  const schema = PasswordResetToken.schema;
  const usuario = schema.path("usuario");
  const tokenHash = schema.path("tokenHash");
  const expiresAt = schema.path("expiresAt");

  assert.equal(usuario.instance, "ObjectId");
  assert.equal(usuario.options.ref, "Usuario");
  assert.equal(usuario.options.required, true);
  assert.equal(tokenHash.instance, "String");
  assert.equal(tokenHash.options.required, true);
  assert.equal(expiresAt.instance, "Date");
  assert.equal(expiresAt.options.required, true);

  const doc = new PasswordResetToken({
    usuario: new mongoose.Types.ObjectId(),
    tokenHash: "hash",
    expiresAt: new Date(Date.now() + 60_000),
  });
  assert.equal(doc.usedAt, null);
  assert.ok(doc.createdAt instanceof Date);
});

test("PasswordResetTokenModel tiene índice único en tokenHash y TTL en expiresAt", () => {
  const indexes = PasswordResetToken.schema.indexes();

  const tokenHashIndex = indexes.find(
    ([fields]) => Object.keys(fields).join(",") === "tokenHash"
  );
  assert.ok(tokenHashIndex, "falta el índice de tokenHash");
  assert.equal(tokenHashIndex[1].unique, true);

  const ttlIndex = indexes.find(
    ([fields]) => Object.keys(fields).join(",") === "expiresAt"
  );
  assert.ok(ttlIndex, "falta el índice TTL de expiresAt");
  assert.equal(ttlIndex[1].expireAfterSeconds, 0);
});

test("UsuarioModel agrega tokenVersion numérico con default 0", () => {
  const tokenVersion = User.schema.path("tokenVersion");

  assert.ok(tokenVersion, "falta tokenVersion en UsuarioModel");
  assert.equal(tokenVersion.instance, "Number");
  assert.equal(tokenVersion.options.default, 0);
});

test("UsuarioModel.findByEmailCaseInsensitive usa collation case-insensitive", async () => {
  const original = User.findOne;
  let captured = null;
  User.findOne = (filter) => ({
    collation: (options) => {
      captured = { filter, options };
      return Promise.resolve(null);
    },
  });

  try {
    await User.findByEmailCaseInsensitive("Usuario@Example.com");
  } finally {
    User.findOne = original;
  }

  assert.deepEqual(captured, {
    filter: { email: "Usuario@Example.com" },
    options: { locale: "en", strength: 2 },
  });
});

test("PasswordResetToken.findLatestForUser busca por usuario y ordena por createdAt descendente", async () => {
  const original = PasswordResetToken.findOne;
  const userId = new mongoose.Types.ObjectId();
  let captured = null;
  PasswordResetToken.findOne = (filter) => ({
    sort: (sort) => {
      captured = { filter, sort };
      return Promise.resolve(null);
    },
  });

  try {
    await PasswordResetToken.findLatestForUser(userId);
  } finally {
    PasswordResetToken.findOne = original;
  }

  assert.deepEqual(captured, {
    filter: { usuario: userId },
    sort: { createdAt: -1 },
  });
});
