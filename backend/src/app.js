require("dotenv").config();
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

// Middleware
app.set("etag", false);
app.use(bodyParser.json());
app.use(morgan("dev"));
app.use(cookieParser());
app.use(
  cors( {
    credentials: true,
    origin: FRONTEND_URL,
  })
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
