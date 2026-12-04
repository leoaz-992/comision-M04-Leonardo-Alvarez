require("dotenv").config();

const { validateEnvironment } = require("./config/env.js");

validateEnvironment();

const express = require("express");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const bodyParser = require("body-parser");
const cors = require("cors");

const userRoutes = require("./routes/usuarioRoutes.js");
const autenticacionRouter = require("./routes/autenticacionRoutes.js");
const postRoutes = require("./routes/postRoutes.js");
const commentRoutes = require("./routes/commentRoutes.js");
const { UPLOAD_DIR, ensureUploadDir } = require("./config/upload.js");

const app = express();

ensureUploadDir();

const FRONTEND_URL = process.env.FRONTEND_URL;

// Se compara contra el origen normalizado (sin barra final ni ruta) para que
// CORS y la protección de Origin del middleware usen exactamente el mismo valor.
const getOrigin = (value) => {
  try {
    return value ? new URL(value).origin : null;
  } catch {
    return null;
  }
};

const FRONTEND_ORIGIN = getOrigin(FRONTEND_URL);

// Middleware
app.set("etag", false);
app.disable("x-powered-by");
app.use(bodyParser.json());
app.use(morgan("dev"));
app.use(cookieParser());

// Cabeceras básicas de endurecimiento. No reemplazan a un CSP completo, pero
// evitan el sniffing de tipos y el encuadre de la API en otros sitios.
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("Referrer-Policy", "no-referrer");
  next();
});

// Si FRONTEND_URL no está configurada (o no es una URL válida), se deshabilita
// CORS en lugar de permitir cualquier origen. La autenticación cross-site
// depende de ella.
app.use(
  cors(
    FRONTEND_ORIGIN
      ? { credentials: true, origin: FRONTEND_ORIGIN }
      : { credentials: false, origin: false }
  )
);

// Imágenes subidas por los usuarios
app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    dotfiles: "deny",
    maxAge: "1d",
  })
);

// Rutas
app.use(userRoutes);
app.use(postRoutes);
app.use(commentRoutes);
app.use(autenticacionRouter);

module.exports = app;
