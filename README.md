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

## Variables de entorno

El backend valida la configuración al arrancar (`backend/src/config/env.js`). En desarrollo avisa por consola si algo falta; en producción (`NODE_ENV=production`) **no arranca** si la configuración es insegura o incompleta.

| Variable | Obligatoria | Descripción |
|---|---|---|
| `PORT` | No | Puerto del servidor. Entero entre 1 y 65535. Por defecto `3000`. |
| `MONGO_DB_URI` | Sí | URI de MongoDB. Debe empezar con `mongodb://` o `mongodb+srv://`. |
| `FRONTEND_URL` | Sí | URL pública completa del frontend (puede incluir subpath). En producción debe ser `https` y no puede apuntar a `localhost`. |
| `JWT_SECRET_KEY` | Sí | Secreto para firmar JWT y derivar el token CSRF. Mínimo 32 caracteres, aleatorio y distinto por entorno. |
| `TRUST_PROXY` | No | Cantidad de saltos de proxy a confiar (por ejemplo `1` en Render/Heroku/Nginx). Sin proxy, dejar sin definir. |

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
- Las rutas autenticadas (usuario, publicaciones y comentarios) exigen la cabecera `X-CSRF-Token`, calculada como `HMAC-SHA256(JWT_SECRET_KEY, tokenDeSesión)`. El servidor la recalcula y la compara sin estado.
- `/login`, `/registrar`, `/logout` y `/verificar-token` validan `Origin`/`Referer` contra `FRONTEND_URL`; las rutas autenticadas también lo hacen, además de exigir el token CSRF.
- `POST /logout` borra la cookie y responde con `Clear-Site-Data`.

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
4. En producción, `FRONTEND_URL` debe ser `https` y no puede ser `localhost`.
5. Detrás de un proxy inverso, definir `TRUST_PROXY=1` (o la cantidad de saltos correcta).
6. Servir la API por HTTPS: la cookie `Secure` no funciona sobre HTTP (salvo `localhost` en desarrollo).
7. Definir `VITE_BACKEND_URL` en el entorno de build del frontend con la URL pública del backend (con `https`).
8. Ejecutar `npm audit --omit=dev` antes de desplegar.
9. Las imágenes subidas se guardan en `backend/tmp/uploads`; en hostings con filesystem efímero se pierden en cada redeploy salvo que se monte un disco persistente.

## Limitaciones conocidas

- La CSP del documento del SPA se configura en el hosting del frontend (Render), no desde el backend. La API sí tiene CSP propia.
- No hay tests automatizados todavía; la validación se hace con build, lint, `npm audit` y pruebas manuales.
- La recuperación de contraseña y la revocación de sesiones (`tokenVersion`) están planificadas pero no implementadas.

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

## Contacto

Si tienes alguna duda sobre el proyecto, no dudes en preguntarme. Puedes contactarme por:

- LinkedIn: [Leonardo Alvarez](https://www.linkedin.com/in/leonardo-alvarez-2a58761a4)
