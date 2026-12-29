# Backend

API REST de Viajapp (Express + MongoDB/Mongoose). Incluye autenticación con JWT y cookie, protección CSRF, limitación de tasa, recuperación de contraseña por email, subida de imágenes y validación de la configuración al arrancar.

## Puesta en marcha

1. Copiá `.env.example` a `.env` y completá las variables (`MONGO_DB_URI`, `FRONTEND_URL`, `JWT_SECRET_KEY`). Para enviar emails reales configurá también las variables `SMTP_*` y `MAIL_FROM`; en producción son obligatorias.
2. Instalá las dependencias con `npm ci`.
3. Ejecutá `npm run dev` en desarrollo o `npm start` en producción.

## Tests

```sh
npm test          # corre todos los tests una vez
npm run test:watch
```

- Runner: `node:test` (nativo de Node) + `supertest` para las rutas HTTP.
- Los tests están en `test/` y terminan en `.test.js`.
- No requieren MongoDB ni SMTP reales: las consultas de Mongoose y el mailer se mockean con `mock.method` (`node:test`).

### Cómo agregar tests

1. Creá un archivo `test/<área>/<caso>.test.js`.
2. Importá el helper de entorno **antes** que cualquier módulo de la app:
   - desde `test/*.test.js`: `require("./helpers/env.js")`;
   - desde `test/<área>/*.test.js`: `require("../helpers/env.js")`.
3. Requerí `src/app.js` y probá las rutas con `supertest`:

   ```js
   const { test, mock, afterEach } = require("node:test");
   const assert = require("node:assert/strict");
   const request = require("supertest");
   require("../helpers/env.js");

   const app = require("../../src/app.js");
   const User = require("../../src/models/mongoose/UsuarioModel.js");

   afterEach(() => mock.restoreAll());

   test("ejemplo", async () => {
     mock.method(User, "findByEmailCaseInsensitive", async () => null);
     const res = await request(app)
       .post("/recuperar-password")
       .set("X-Forwarded-For", "10.99.0.1")
       .send({ email: "usuario@example.com" });
     assert.equal(res.status, 200);
   });
   ```

4. Los endpoints tienen rate limiting por IP. Como `test/helpers/env.js` activa `TRUST_PROXY=1`, usá una IP distinta por test con `X-Forwarded-For` para no compartir cupo entre tests.
5. Restaurá los mocks con `mock.restoreAll()` en un `afterEach` para no contaminar otros tests del archivo.
6. `test/helpers/env.js` define el entorno de test (`NODE_ENV=test`, `JWT_SECRET_KEY`, `FRONTEND_URL`, `MONGO_DB_URI`) y borra las variables `SMTP_*` para usar el fallback del mailer.

Los tests verifican la lógica y las consultas que arma el código contra mocks; no cubren MongoDB real (índice TTL, unicidad o concurrencia de `findOneAndUpdate`) ni el envío SMTP real.

La documentación completa (variables de entorno, seguridad, pruebas y despliegue) está en el [README principal](../README.md).
