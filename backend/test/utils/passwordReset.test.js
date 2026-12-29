const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
require("../helpers/env.js");

const {
  RESET_TOKEN_REGEX,
  generateResetToken,
  hashResetToken,
  getResetTokenTtlMinutes,
  getResetTokenTtlMs,
  buildResetUrl,
} = require("../../src/utils/passwordReset.js");
const { normalizePublicUrl } = require("../../src/config/origins.js");

test("generateResetToken genera 32 bytes en base64url (43 caracteres)", () => {
  const token = generateResetToken();

  assert.equal(token.length, 43);
  assert.match(token, RESET_TOKEN_REGEX);
  assert.notEqual(token, generateResetToken());
});

test("hashResetToken devuelve SHA-256 hexadecimal determinista", () => {
  const token = generateResetToken();
  const expected = crypto.createHash("sha256").update(token).digest("hex");

  assert.equal(hashResetToken(token), expected);
  assert.equal(hashResetToken(token), hashResetToken(token));
  assert.notEqual(hashResetToken(token), hashResetToken(generateResetToken()));
  assert.match(hashResetToken(token), /^[a-f0-9]{64}$/);
});

test("TTL por defecto de 30 minutos y configurable por entorno", () => {
  const previous = process.env.PASSWORD_RESET_TTL_MINUTES;
  try {
    delete process.env.PASSWORD_RESET_TTL_MINUTES;
    assert.equal(getResetTokenTtlMinutes(), 30);
    assert.equal(getResetTokenTtlMs(), 30 * 60 * 1000);

    process.env.PASSWORD_RESET_TTL_MINUTES = "15";
    assert.equal(getResetTokenTtlMinutes(), 15);
    assert.equal(getResetTokenTtlMs(), 15 * 60 * 1000);

    process.env.PASSWORD_RESET_TTL_MINUTES = "0";
    assert.equal(getResetTokenTtlMinutes(), 30);

    process.env.PASSWORD_RESET_TTL_MINUTES = "no-es-numero";
    assert.equal(getResetTokenTtlMinutes(), 30);
  } finally {
    if (previous === undefined) {
      delete process.env.PASSWORD_RESET_TTL_MINUTES;
    } else {
      process.env.PASSWORD_RESET_TTL_MINUTES = previous;
    }
  }
});

test("buildResetUrl conserva el subpath de GitHub Pages", () => {
  const token = generateResetToken();
  const url = buildResetUrl(
    token,
    "https://leoaz-992.github.io/comision-M04-Leonardo-Alvarez/"
  );

  assert.equal(
    url,
    `https://leoaz-992.github.io/comision-M04-Leonardo-Alvarez/?resetToken=${token}`
  );
});

test("buildResetUrl funciona en la raíz y no duplica barras", () => {
  const token = generateResetToken();

  assert.equal(
    buildResetUrl(token, "http://localhost:5173"),
    `http://localhost:5173/?resetToken=${token}`
  );
  assert.equal(
    buildResetUrl(token, "http://localhost:5173/"),
    `http://localhost:5173/?resetToken=${token}`
  );
});

test("normalizePublicUrl quita barra final, query y hash pero conserva el path", () => {
  assert.equal(
    normalizePublicUrl("https://leoaz-992.github.io/comision-M04-Leonardo-Alvarez/"),
    "https://leoaz-992.github.io/comision-M04-Leonardo-Alvarez"
  );
  assert.equal(
    normalizePublicUrl("http://localhost:5173/"),
    "http://localhost:5173"
  );
  assert.equal(
    normalizePublicUrl("https://ejemplo.com/app/?x=1#seccion"),
    "https://ejemplo.com/app"
  );
  assert.equal(normalizePublicUrl("no-es-una-url"), null);
});
