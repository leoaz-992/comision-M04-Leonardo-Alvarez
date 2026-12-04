const { body } = require("express-validator");
const Post = require("../models/mongoose/postModel.js");
const Comment = require("../models/mongoose/comentarioModel.js");

const numberOfValidCharacters = {
  MIN: 3,
  DESCRIPTION_MAX: 1500,
};

const commentFieldValidations = [
  // El autor ya no se recibe por body: se toma del token en el controlador.
  body("post")
    .isMongoId()
    .withMessage("El post no es un id valido.")
    .bail()
    .custom((value) => {
      return Post.findById(value).then((post) => {
        if (!post) {
          return Promise.reject("El Post no existe.");
        }
      });
    }),
  body("comment")
    .trim()
    .notEmpty()
    .withMessage("El comentario no puede estar vacio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `EL comentario debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.DESCRIPTION_MAX })
    .withMessage(
      `El comentario no puede tener mas de ${numberOfValidCharacters.DESCRIPTION_MAX} caracteres.`
    ),
];

//valida al editar un comentario
const editcommentFieldValidations = [
  body("id")
    .isMongoId()
    .withMessage("no es un id valido.")
    .bail()
    .custom((value) => {
      return Comment.findById(value).then((comment) => {
        if (!comment) {
          return Promise.reject("No se encontro el comentario.");
        }
      });
    }),
  body("comment")
    .trim()
    .notEmpty()
    .withMessage("El comentario es obligatorio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `EL comentario debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.DESCRIPTION_MAX })
    .withMessage(
      `El comentario no puede tener mas de ${numberOfValidCharacters.DESCRIPTION_MAX} caracteres.`
    ),
];

const deletecommentValidation = [
  body("id")
    .isMongoId()
    .withMessage("no existe el comentario.")
    .custom((value) => {
      return Comment.findById(value).then((comment) => {
        if (!comment) {
          return Promise.reject("No se encontro el comentario.");
        }
      });
    }),
];

module.exports = {
  commentFieldValidations,
  editcommentFieldValidations,
  deletecommentValidation,
};
