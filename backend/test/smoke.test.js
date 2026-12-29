const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
require("./helpers/env.js");
const app = require("../src/app.js");

test("infra: una ruta inexistente responde 404 en JSON", async () => {
  const res = await request(app).get("/ruta-que-no-existe");

  assert.equal(res.status, 404);
  assert.match(res.headers["content-type"], /application\/json/);
  assert.equal(res.body.message, "Recurso no encontrado.");
});
