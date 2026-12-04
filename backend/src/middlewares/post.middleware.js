const { param, body } = require("express-validator");
const Post = require("../models/mongoose/postModel.js");
const { IMAGE_URL_REGEX } = require("../config/upload.js");

const MAX_IMAGE_URL_LENGTH = 2048;

// Acepta una URL externa (solo http/https) o una ruta local generada por la
// subida de imágenes. Evita esquemas peligrosos como javascript: o data:.
const isValidImageReference = (value) => {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_IMAGE_URL_LENGTH
  ) {
    return false;
  }
  if (IMAGE_URL_REGEX.test(value)) return true;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const numberOfValidCharacters = {
  MIN: 3,
  MAX: 60,
  DESCRIPTION_MAX: 2000,
};

//valida los campoos al crear un post
const postFieldValidations = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("El titulo del post es obligatorio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage("El titulo deb tener al menos 3 caracteres.")
    .isLength({ max: numberOfValidCharacters.MAX })
    .withMessage(
      `El titulo no puede tener mas de ${numberOfValidCharacters.MAX} caracteres.`
    )
    .custom((value, { req }) => {
      return Post.findOne({ autor: req.user.id, title: value }).then(
        (post) => {
          if (post) {
            return Promise.reject(
              "Ya existe un post con ese titulo del mismo autor."
            );
          }
        }
      );
    }),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("La descripcion del post es obligatorio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `EL post debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.DESCRIPTION_MAX })
    .withMessage(
      `El post no puede tener mas de ${numberOfValidCharacters.DESCRIPTION_MAX} caracteres.`
    )
    .custom((value, { req }) => {
      return Post.findOne({ autor: req.user.id, description: value }).then(
        (post) => {
          if (post) {
            return Promise.reject("La descripcion del post ya existe.");
          }
        }
      );
    }),
  body("imageURL")
    .trim()
    .optional({ checkFalsy: true })
    .custom(isValidImageReference)
    .withMessage("La imagen debe ser una URL válida o una imagen subida."),
];

//valida al editar un post
const editPostFieldValidations = [
  body("id").isMongoId().withMessage("El id del post no es válido."),
  body("title")
    .optional({ checkFalsy: true })
    .trim()
    .notEmpty()
    .withMessage("El titulo del post es obligatorio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage("El titulo deb tener al menos 3 caracteres.")
    .isLength({ max: numberOfValidCharacters.MAX })
    .withMessage(
      `El titulo no puede tener mas de ${numberOfValidCharacters.MAX} caracteres.`
    )
    .custom((value, { req }) => {
      return Post.findOne({ autor: req.user.id, title: value }).then(
        (post) => {
          if (post && post._id != req.body.id) {
            return Promise.reject(
              "Ya existe un post con ese titulo del mismo autor."
            );
          }
        }
      );
    }),
  body("description")
    .optional({ checkFalsy: true })
    .trim()
    .notEmpty()
    .withMessage("La descripcion del post es obligatorio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `EL post debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.DESCRIPTION_MAX })
    .withMessage(
      `El post no puede tener mas de ${numberOfValidCharacters.DESCRIPTION_MAX} caracteres.`
    )
    .custom((value, { req }) => {
      return Post.findOne({ autor: req.user.id, description: value }).then(
        (post) => {
          if (post) {
            if (post && post._id != req.body.id) {
              return Promise.reject("La descripcion del post ya existe.");
            }
          }
        }
      );
    }),
  body("imageURL")
    .trim()
    .optional({ checkFalsy: true })
    .custom(isValidImageReference)
    .withMessage("La imagen debe ser una URL válida o una imagen subida."),
];

const deletePostValidation = [
  param("postId")
    .isMongoId()
    .withMessage("no es un id valido")
    .custom((value) => {
      return Post.findById(value).then((post) => {
        if (!post) {
          return Promise.reject("No se encontro el post.");
        }
      });
    }),
];

module.exports = {
  postFieldValidations,
  editPostFieldValidations,
  deletePostValidation,
  isValidImageReference,
};
