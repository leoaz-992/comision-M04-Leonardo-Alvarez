const fileUpload = require("express-fileupload");
const { MAX_FILE_SIZE, ALLOWED_IMAGE_TYPES } = require("../config/upload.js");

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

/**
 * Detecta el tipo real de imagen leyendo los primeros bytes del archivo.
 * No se confía en la extensión ni en el mimetype que envía el cliente.
 */
const detectImageType = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return "image/png";
  }

  // WebP: "RIFF" en los bytes 0-3 y "WEBP" en los bytes 8-11
  const isRiff = buffer.subarray(0, 4).toString("ascii") === "RIFF";
  const isWebp = buffer.subarray(8, 12).toString("ascii") === "WEBP";
  if (isRiff && isWebp) {
    return "image/webp";
  }

  return null;
};

const parseMultipart = (req, res, next) => {
  fileUpload({
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: 1,
      fields: 5,
      parts: 10,
    },
    abortOnLimit: false,
    createParentPath: true,
    safeFileNames: true,
    preserveExtension: true,
    useTempFiles: false,
  })(req, res, (error) => {
    if (error) {
      // Los límites de tamaño responden 413; el resto, 400.
      const isTooLarge =
        error.code === "LIMIT_FILE_SIZE" || error.code === "LIMIT_PART_COUNT";

      return res.status(isTooLarge ? 413 : 400).json({
        mensaje: isTooLarge
          ? "La imagen supera el límite de 5 MB."
          : "No se pudo procesar el archivo enviado.",
      });
    }
    next();
  });
};

const validateImage = (req, res, next) => {
  if (!req.files || Object.keys(req.files).length === 0) {
    return next();
  }

  const uploaded = req.files.image;

  if (!uploaded) {
    return res.status(400).json({
      mensaje: 'El archivo debe enviarse en el campo "image".',
    });
  }

  if (Array.isArray(uploaded)) {
    return res.status(400).json({
      mensaje: "Solo se permite subir una imagen.",
    });
  }

  if (uploaded.truncated || uploaded.size > MAX_FILE_SIZE) {
    return res.status(413).json({
      mensaje: "La imagen supera el límite de 5 MB.",
    });
  }

  // hasOwn evita aceptar claves heredadas del prototipo (__proto__, constructor).
  if (
    typeof uploaded.mimetype !== "string" ||
    !Object.hasOwn(ALLOWED_IMAGE_TYPES, uploaded.mimetype)
  ) {
    return res.status(400).json({
      mensaje: "Formato no permitido. Usá JPG, JPEG, WebP o PNG.",
    });
  }

  const detectedType = detectImageType(uploaded.data);

  if (!detectedType) {
    return res.status(400).json({
      mensaje: "El archivo no es una imagen válida.",
    });
  }

  if (detectedType !== uploaded.mimetype) {
    return res.status(400).json({
      mensaje: "El contenido del archivo no coincide con su tipo.",
    });
  }

  req.imageFile = uploaded;
  return next();
};

const uploadImage = [parseMultipart, validateImage];

module.exports = { uploadImage, detectImageType };
