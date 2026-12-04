require("dotenv").config();

const { validateEnvironment } = require("./config/env.js");

validateEnvironment();

const express = require("express");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const bodyParser = require("body-parser");
const cors = require("cors");
const helmet = require("helmet");

const userRoutes = require("./routes/usuarioRoutes.js");
const autenticacionRouter = require("./routes/autenticacionRoutes.js");
const postRoutes = require("./routes/postRoutes.js");
const commentRoutes = require("./routes/commentRoutes.js");
const { UPLOAD_DIR, ensureUploadDir } = require("./config/upload.js");
const { FRONTEND_ORIGIN } = require("./config/origins.js");
const { apiLimiter } = require("./middlewares/rateLimit.middleware.js");

const app = express();

// Detrás de un proxy inverso (Render, Heroku, Nginx) hay que confiar en él para
// que req.ip sea la IP real y el rate limiting no comparta cupo entre usuarios.
// Sin proxy, dejar TRUST_PROXY sin definir.
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set("trust proxy", Number.isNaN(hops) ? process.env.TRUST_PROXY : hops);
}

ensureUploadDir();

// Middleware de seguridad. El backend sirve una API JSON, así que la CSP se
// limita a bloquear todo lo que no sea datos (la CSP del documento del SPA se
// configura en el hosting del frontend).
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
      },
    },
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts: { maxAge: 15552000, includeSubDomains: true, preload: false },
  })
);
app.use((req, res, next) => {
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  );
  res.append("Vary", "Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site");
  next();
});

app.disable("x-powered-by");
app.set("etag", false);

app.use(bodyParser.json({ limit: "100kb" }));
app.use(morgan("dev"));
app.use(cookieParser());

// CORS: solo el origen exacto del frontend, con credenciales y la cabecera
// CSRF permitida. Si FRONTEND_URL no está configurada, no se autoriza ningún
// origen de navegador (fail closed).
app.use(
  cors({
    credentials: true,
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      return callback(null, origin === FRONTEND_ORIGIN);
    },
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Accept", "Content-Type", "X-CSRF-Token"],
    maxAge: 600,
    optionsSuccessStatus: 204,
  })
);

// Imágenes subidas por los usuarios. Son recursos embebidos desde el frontend
// (otro origen), por eso CORP debe permitirlo; el resto de la API queda con
// CORP same-origin.
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Content-Disposition", "inline");
    next();
  },
  express.static(UPLOAD_DIR, {
    dotfiles: "deny",
    index: false,
    maxAge: "1d",
    immutable: true,
  })
);

// Límite general de la API (las imágenes de /uploads quedan fuera).
app.use(apiLimiter);

// Rutas
app.use(userRoutes);
app.use(postRoutes);
app.use(commentRoutes);
app.use(autenticacionRouter);

// 404 en JSON (evita respuestas HTML por defecto).
app.use((req, res) => {
  res.status(404).json({ message: "Recurso no encontrado." });
});

// Manejador de errores central: nunca expone stack, mensajes internos ni
// detalles de Mongoose al cliente.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.type === "entity.too.large") {
    return res
      .status(413)
      .json({ message: "El cuerpo de la petición es demasiado grande." });
  }

  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ message: "El cuerpo de la petición no es JSON válido." });
  }

  const status = err.status || err.statusCode || 500;

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.path}:`, err.name);
    return res.status(500).json({ message: "Ocurrió un error interno." });
  }

  return res.status(status).json({
    message: "No se pudo procesar la petición.",
  });
});

module.exports = app;
