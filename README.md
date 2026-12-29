# comision - M04 - Leonardo - Alvarez

## Descripción

Plataforma interactiva que permite a los usuarios crear cuentas, subir publicaciones con imágenes y participar en conversaciones al comentar las publicaciones de otros usuarios. Además, los usuarios tienen un perfil personal donde pueden ver sus propias publicaciones y los comentarios que han hecho en la plataforma.

Visita el sitio desplegado [viajapp](https://viajaapp-front.onrender.com/) :airplane:

## Requisitos

Para ejecutar este proyecto se necesita tener instalado:

1. Node.js `>=22.12.0` y npm `>=10` (los `.nvmrc` de `backend/` y `frontend/` fijan Node 26).
2. MongoDB (local o una URI de MongoDB Atlas).

## Instalación

Para instalar las dependencias del proyecto usa los siguientes comandos:

### Para Express

> cd backend/

> npm ci

### Para React

> cd frontend/

> npm ci

Los `package-lock.json` están versionados para que las instalaciones sean reproducibles. Usá `npm ci` en CI y despliegues; `npm install` solo si necesitás modificar dependencias.

## Ejecución

Para iniciar los servidores de desarrollo, sigue estos pasos:

### Backend Express

Dirígete a la ruta donde se encuentra el proyecto y ejecuta:

> cd backend/

> npm run dev

Esto iniciará el servidor de Express en el puerto 3000.

### Frontend React

Dirígete a la ruta donde se encuentra el proyecto y ejecuta:

> cd frontend/

> npm run dev

Esto iniciará el servidor de React en el puerto 5173.

## Pruebas

Los tests no necesitan MongoDB ni un servidor SMTP reales: las consultas de Mongoose y el envío de emails se simulan con mocks.

### Backend

```sh
cd backend/
npm test          # ejecuta todos los tests una vez
npm run test:watch
```

- Runner: `node:test` (incluido en Node) + `supertest` para las rutas HTTP.
- Los archivos están en `backend/test/` y terminan en `.test.js`.
- `test/helpers/env.js` define el entorno de test (`NODE_ENV=test`, `JWT_SECRET_KEY`, `FRONTEND_URL`, `MONGO_DB_URI`, `TRUST_PROXY=1`) y debe importarse **antes** que `src/app.js`.
- Los tests mockean métodos de Mongoose con `mock.method(...)` y restauran todo en `afterEach(() => mock.restoreAll())`.
- Cada test que pega a endpoints con rate limiting usa una IP propia con `X-Forwarded-For` para no compartir cupo, porque `TRUST_PROXY=1` está activo en tests.
- Para agregar un test de un endpoint nuevo: creá `test/<área>/<caso>.test.js`, importá el helper de entorno (`./helpers/env.js` o `../helpers/env.js` según la profundidad), requerí `src/app.js` y usá `request(app)`.

### Frontend

```sh
cd frontend/
npm test          # ejecuta todos los tests una vez
npm run test:watch
```

- Runner: Vitest con `jsdom` y Testing Library (`@testing-library/react`, `user-event` y `jest-dom`).
- La configuración está en `frontend/vite.config.js` (bloque `test`) y `frontend/src/test/setup.js`.
- Los tests están en `src/test/` con extensión `.test.js` o `.test.jsx`.
- Las peticiones HTTP se simulan con `vi.mock("../../api/auth.js", ...)` (o el módulo de API correspondiente); no hace falta levantar el backend.
- Los componentes que usan router se renderizan dentro de `MemoryRouter`/`Routes`; los que usan autenticación mockean `useAuth` con `vi.hoisted` + `vi.mock`.
- Para correr un solo archivo o un solo test: `npx vitest run src/test/components/LoginForm.test.jsx` o `npx vitest run -t "nombre del test"`.

### Qué no cubren los tests

- No hay integración contra MongoDB real: el índice TTL, la unicidad de `tokenHash` y la atomicidad real de `findOneAndUpdate` no se ejercitan (se verifica la consulta que arma el controlador).
- No se envía un correo real: el transporte SMTP se mockea y el fallback de desarrollo se prueba capturando `console.log`.
- No hay E2E de navegador; el flujo completo se valida manualmente con SMTP de prueba (por ejemplo Mailtrap) o con el enlace impreso en consola en desarrollo.

## Variables de entorno

El backend valida la configuración al arrancar (`backend/src/config/env.js`). En desarrollo avisa por consola si algo falta; en producción (`NODE_ENV=production`) **no arranca** si la configuración es insegura o incompleta.

| Variable | Obligatoria | Descripción |
|---|---|---|
| `PORT` | No | Puerto del servidor. Entero entre 1 y 65535. Por defecto `3000`. |
| `MONGO_DB_URI` | Sí | URI de MongoDB. Debe empezar con `mongodb://` o `mongodb+srv://`. |
| `FRONTEND_URL` | Sí | URL pública completa del frontend (puede incluir subpath). Se usa para CORS, para validar `Origin`/`Referer` y para armar el enlace de recuperación de contraseña (conserva el subpath). En producción debe ser `https` y no puede apuntar a `localhost`. |
| `JWT_SECRET_KEY` | Sí | Secreto para firmar JWT y derivar el token CSRF. Mínimo 32 caracteres, aleatorio y distinto por entorno. |
| `TRUST_PROXY` | No | Cantidad de saltos de proxy a confiar (por ejemplo `1` en Render/Heroku/Nginx). Sin proxy, dejar sin definir. |
| `SMTP_HOST` | Sí en producción | Host del servidor SMTP (por ejemplo `smtp.gmail.com` o el de un proveedor transaccional). |
| `SMTP_PORT` | Sí en producción | Puerto SMTP, entero entre 1 y 65535 (por ejemplo `587` o `465`). |
| `SMTP_SECURE` | No | `"true"` para TLS implícito (normalmente puerto 465); `"false"` o sin definir para STARTTLS (normalmente 587). |
| `SMTP_USER` | Sí en producción | Usuario de autenticación SMTP. |
| `SMTP_PASS` | Sí en producción | Contraseña o API key del proveedor SMTP. |
| `MAIL_FROM` | Sí en producción | Remitente de los emails (por ejemplo `Viajapp <no-reply@tu-dominio.com>`). |
| `PASSWORD_RESET_TTL_MINUTES` | No | Vigencia del enlace de recuperación en minutos. Entero positivo; por defecto `30`. |

En producción (`NODE_ENV=production`) el servidor no arranca si falta alguna variable SMTP. En desarrollo, si SMTP no está configurado, el enlace de recuperación se imprime en la consola del backend en lugar de enviarse por correo.

Para generar un secreto seguro:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

El archivo `backend/.env` no se versiona. Usá `backend/.env.example` como plantilla y nunca subas valores reales.

### Frontend

El frontend usa variables de Vite con prefijo `VITE_`:

| Variable | Obligatoria | Descripción |
|---|---|---|
| `VITE_BACKEND_URL` | Sí en producción | URL pública del backend (por ejemplo `https://tu-backend.onrender.com`). Se usa como `baseURL` de las peticiones y para resolver las imágenes subidas en `/uploads/...`. Si no se define, toma `http://localhost:3000`. Se incrusta en tiempo de build, así que debe estar configurada antes de ejecutar `npm run build`. |

El archivo `frontend/.env` tampoco se versiona. Usá `frontend/.env.example` como plantilla.

## Seguridad

### Sesión y CSRF

La aplicación mantiene una arquitectura cross-site (frontend y API en orígenes distintos):

- La sesión viaja en una cookie `__Host-token` con `HttpOnly`, `Secure`, `SameSite=None`, `Partitioned` y `Path=/`. No se puede leer desde JavaScript.
- El JWT se firma con `JWT_SECRET_KEY` y expira en 1 día; la cookie expira a las 5 horas.
- El JWT incluye `tokenVersion`. En cada petición autenticada se compara con el `tokenVersion` actual del usuario en la base; si no coincide se rechaza con `401` y se limpia la cookie. Los tokens emitidos antes de existir este campo se tratan como versión `0`.
- Las rutas autenticadas (usuario, publicaciones y comentarios) exigen la cabecera `X-CSRF-Token`, calculada como `HMAC-SHA256(JWT_SECRET_KEY, tokenDeSesión)`. El servidor la recalcula y la compara sin estado.
- `/login`, `/registrar`, `/logout`, `/verificar-token`, `/recuperar-password` y `/restablecer-password` validan `Origin`/`Referer` contra `FRONTEND_URL`; las rutas autenticadas también lo hacen, además de exigir el token CSRF.
- `POST /logout` borra la cookie y responde con `Clear-Site-Data`.

### Recuperación de contraseña

- `POST /recuperar-password` responde siempre `200` con un mensaje genérico, exista o no la cuenta, para no filtrar qué emails están registrados.
- Si la cuenta existe se genera un token aleatorio de 32 bytes en `base64url`; en la base solo se guarda su hash SHA-256. El token vence a los 30 minutos (configurable), es de un solo uso y hay un cooldown de 60 segundos por email.
- El email incluye el enlace `FRONTEND_PUBLIC_URL/?resetToken=<token>`. El frontend detecta `resetToken` en la raíz y muestra el formulario de nueva contraseña fuera del `Layout`/`Navbar`; `index.html` fija `<meta name="referrer" content="no-referrer">` para no filtrar el token por `Referer`.
- `POST /restablecer-password` reclama el token atómicamente (`findOneAndUpdate` con `usedAt: null` y `expiresAt > ahora`), guarda la nueva contraseña con bcrypt (12 rondas), incrementa `tokenVersion` (invalidando todas las sesiones), borra los tokens restantes y limpia la cookie de sesión con `Clear-Site-Data`.
- El envío del email no bloquea la respuesta; si falla se registra el error sin loguear el token.
- El cambio de contraseña autenticado (`PATCH /usuario`) también incrementa `tokenVersion`, invalida los enlaces de recuperación pendientes y reemite la cookie y el `csrfToken` de la sesión actual.

### Contraseñas y autorización

- Las contraseñas se hashean con bcrypt (12 rondas) y nunca se devuelven en las respuestas.
- La identidad se toma siempre del JWT (`req.user.id`), no del cuerpo de la petición.
- La autoría es obligatoria en usuarios, publicaciones y comentarios: solo el autor puede editar o borrar sus recursos.
- Los IDs de MongoDB se validan antes de consultar.

### Cabeceras y CORS

- `helmet` con CSP para la API (`default-src 'none'`, `frame-ancestors 'none'`, etc.).
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- HSTS (`max-age=15552000; includeSubDomains`), `Permissions-Policy` y `Vary` para Fetch Metadata.
- CORS solo permite el origen exacto derivado de `FRONTEND_URL`, con credenciales y `X-CSRF-Token`.
- El cuerpo JSON está limitado a `100kb`.

### Rate limiting

Los límites son por IP; detrás de un proxy hay que configurar `TRUST_PROXY` para que `req.ip` sea la IP real.

| Ruta | Límite |
|---|---|
| `POST /login` | 10 intentos fallidos cada 15 minutos. Un login correcto no consume cupo. |
| `POST /registrar` | 5 registros por hora. |
| `POST /recuperar-password` | 5 solicitudes por hora. |
| `POST /restablecer-password` | 10 intentos cada 15 minutos. |
| API general | 300 peticiones cada 15 minutos (excepto `/uploads`). |

### Subidas de archivos

- Un solo archivo por petición, máximo 5 MB.
- Solo se aceptan `image/jpeg`, `image/png` y `image/webp`.
- Los archivos se guardan con un UUID y se sirven desde `/uploads` con `Content-Disposition: inline` y CORP `cross-origin`.

### Dependencias

- `npm audit --omit=dev` no reporta vulnerabilidades en backend ni frontend.
- Los `package-lock.json` de backend y frontend están versionados.

## Despliegue

Checklist mínimo:

1. Usar Node `>=22.12.0` (los `.nvmrc` fijan Node 26).
2. Instalar con `npm ci` en `backend/` y `frontend/`.
3. Definir `MONGO_DB_URI`, `FRONTEND_URL` y `JWT_SECRET_KEY` en el entorno del servidor.
4. En producción, `FRONTEND_URL` debe ser `https`, no puede ser `localhost` y debe incluir el subpath si el frontend se sirve bajo uno (el enlace de recuperación lo conserva).
5. Configurar `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` y, si corresponde, `SMTP_SECURE`; en producción son obligatorias. Para entregar emails reales conviene un proveedor con SPF/DKIM configurados.
6. Detrás de un proxy inverso, definir `TRUST_PROXY=1` (o la cantidad de saltos correcta).
7. Servir la API por HTTPS: la cookie `Secure` no funciona sobre HTTP (salvo `localhost` en desarrollo).
8. Definir `VITE_BACKEND_URL` en el entorno de build del frontend con la URL pública del backend (con `https`).
9. Ejecutar `npm test` en backend y frontend, `npm run build` en frontend y `npm audit --omit=dev` antes de desplegar.
10. Las imágenes subidas se guardan en `backend/tmp/uploads`; en hostings con filesystem efímero se pierden en cada redeploy salvo que se monte un disco persistente.

## Limitaciones conocidas

- La CSP del documento del SPA se configura en el hosting del frontend (Render), no desde el backend. La API sí tiene CSP propia.
- Los tests de backend usan mocks de Mongoose: no ejercitan MongoDB real ni el índice TTL, la unicidad de `tokenHash` o la atomicidad real de `findOneAndUpdate`, y no envían correos reales. Queda como mejora pendiente un test de integración opcional con `MONGODB_TEST_URI` y un E2E con un proveedor tipo Mailtrap.
- Un refresh directo en `/recuperar-password` o `/restablecer-password` puede dar `404` en GitHub Pages porque no hay fallback SPA; el enlace del email usa la raíz (`/?resetToken=...`) justamente para evitarlo.
- El frontend no tiene tests E2E de navegador; el flujo completo se prueba manualmente.

## Reporte de vulnerabilidades

Ver [SECURITY.md](SECURITY.md). No abras un issue público con detalles de una vulnerabilidad.

## Tecnologías

Este proyecto utiliza las siguientes tecnologías:

- [React](https://react.dev/): una biblioteca de JavaScript para crear interfaces de usuario.
- [React Router](https://reactrouter.com/): enrutamiento del lado del cliente para la SPA.
- [Vite](https://vite.dev/): servidor de desarrollo y empaquetador del frontend.
- [Bootstrap](https://getbootstrap.com/) y [React Bootstrap](https://react-bootstrap.netlify.app/): estilos y componentes responsivos.
- [Axios](https://axios-http.com/): cliente HTTP del frontend.
- [Express](https://expressjs.com/): un framework de Node.js para crear aplicaciones web.
- [MongoDB](https://www.mongodb.com/) y [Mongoose](https://mongoosejs.com/): base de datos no relacional y modelado de datos.
- [express-validator](https://express-validator.github.io/docs/): middleware para validar y sanear los datos de las solicitudes HTTP.
- [express-fileupload](https://github.com/richardgirges/express-fileupload): parseo de archivos en peticiones multipart.
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken): generación y verificación de tokens JWT (JSON Web Token) para la autenticación y autorización de los usuarios.
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js): hash de contraseñas.
- [helmet](https://helmetjs.github.io/): cabeceras de seguridad HTTP.
- [express-rate-limit](https://express-rate-limit.mintlify.app/): limitación de tasa de peticiones.
- [Nodemailer](https://nodemailer.com/): envío de emails por SMTP.
- [Vitest](https://vitest.dev/) y [Testing Library](https://testing-library.com/): tests del frontend. El backend usa `node:test` y [Supertest](https://github.com/ladjs/supertest).

## Contacto

Si tienes alguna duda sobre el proyecto, no dudes en preguntarme. Puedes contactarme por:

- LinkedIn: [Leonardo Alvarez](https://www.linkedin.com/in/leonardo-alvarez-2a58761a4)
