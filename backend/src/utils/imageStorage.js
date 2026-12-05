const path = require("path");
const fs = require("fs/promises");
const crypto = require("crypto");

const {
  UPLOAD_DIR,
  ALLOWED_IMAGE_TYPES,
  IMAGE_URL_REGEX,
} = require("../config/upload.js");

/**
 * Guarda una imagen subida en disco con un nombre seguro.
 * Devuelve la ruta pública ("/uploads/<uuid>.<ext>") y la ruta absoluta.
 */
const saveImage = async (file) => {
  const extension =
    typeof file.mimetype === "string" &&
    Object.hasOwn(ALLOWED_IMAGE_TYPES, file.mimetype)
      ? ALLOWED_IMAGE_TYPES[file.mimetype]
      : null;

  if (!extension) {
    const error = new Error("Formato de imagen no permitido.");
    error.status = 400;
    throw error;
  }

  const fileName = `${crypto.randomUUID()}${extension}`;
  const absolutePath = path.join(UPLOAD_DIR, fileName);

  await file.mv(absolutePath);

  return {
    imageURL: `/uploads/${fileName}`,
    absolutePath,
  };
};

/**
 * Borra una imagen local. Ignora URLs externas y archivos inexistentes.
 */
const deleteLocalImage = async (imageURL) => {
  if (!imageURL || !IMAGE_URL_REGEX.test(imageURL)) return false;

  // path.basename evita cualquier intento de path traversal.
  const fileName = path.basename(imageURL);

  try {
    await fs.unlink(path.join(UPLOAD_DIR, fileName));
    return true;
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("No se pudo borrar la imagen:", error.message);
    }
    return false;
  }
};

module.exports = { saveImage, deleteLocalImage };
