const path = require("path");
const fs = require("fs");

const UPLOAD_DIR = path.join(__dirname, "../../tmp/uploads");

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

// Tipos permitidos y extensión con la que se guardan en disco.
const ALLOWED_IMAGE_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

// Solo se aceptan referencias generadas por nosotros (uuid + extensión).
const IMAGE_URL_REGEX = /^\/uploads\/[a-f0-9-]+\.(jpe?g|webp|png)$/i;

const ensureUploadDir = () => {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
};

module.exports = {
  UPLOAD_DIR,
  MAX_FILE_SIZE,
  ALLOWED_IMAGE_TYPES,
  IMAGE_URL_REGEX,
  ensureUploadDir,
};
