const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const BACKEND_DIR = path.resolve(__dirname, "../..");

const baseProductionEnv = {
  NODE_ENV: "production",
  JWT_SECRET_KEY: "a".repeat(48),
  FRONTEND_URL: "https://leoaz-992.github.io/comision-M04-Leonardo-Alvarez",
  MONGO_DB_URI: "mongodb+srv://user:pass@cluster.example.mongodb.net/viajapp",
  PORT: "3000",
  SMTP_HOST: "smtp.example.com",
  SMTP_PORT: "587",
  SMTP_SECURE: "false",
  SMTP_USER: "usuario-smtp",
  SMTP_PASS: "password-smtp",
  MAIL_FROM: "Viajapp <no-reply@example.com>",
};

const runValidate = (envOverrides = {}) => {
  const env = { ...process.env, ...baseProductionEnv, ...envOverrides };
  for (const [key, value] of Object.entries(envOverrides)) {
    if (value === undefined) delete env[key];
  }

  return spawnSync(
    process.execPath,
    ["-e", "require('./src/config/env.js').validateEnvironment()"],
    { cwd: BACKEND_DIR, env, encoding: "utf8" }
  );
};

test("validateEnvironment acepta producción con SMTP completo", () => {
  const result = runValidate();

  assert.equal(result.status, 0, result.stderr);
});

test("validateEnvironment exige las variables SMTP en producción", () => {
  const result = runValidate({
    SMTP_HOST: undefined,
    SMTP_PORT: undefined,
    SMTP_USER: undefined,
    SMTP_PASS: undefined,
    MAIL_FROM: undefined,
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /SMTP_HOST/);
  assert.match(result.stderr, /SMTP_PORT/);
  assert.match(result.stderr, /SMTP_USER/);
  assert.match(result.stderr, /SMTP_PASS/);
  assert.match(result.stderr, /MAIL_FROM/);
});

test("validateEnvironment rechaza SMTP_PORT y SMTP_SECURE inválidos", () => {
  const badPort = runValidate({ SMTP_PORT: "99999" });
  assert.notEqual(badPort.status, 0);
  assert.match(badPort.stderr, /SMTP_PORT/);

  const badSecure = runValidate({ SMTP_SECURE: "quizas" });
  assert.notEqual(badSecure.status, 0);
  assert.match(badSecure.stderr, /SMTP_SECURE/);
});

test("validateEnvironment no exige SMTP en desarrollo", () => {
  const result = runValidate({
    NODE_ENV: "development",
    SMTP_HOST: undefined,
    SMTP_PORT: undefined,
    SMTP_USER: undefined,
    SMTP_PASS: undefined,
    MAIL_FROM: undefined,
    FRONTEND_URL: "http://localhost:5173",
    MONGO_DB_URI: "mongodb://127.0.0.1:27017/backend",
  });

  assert.equal(result.status, 0, result.stderr);
});
