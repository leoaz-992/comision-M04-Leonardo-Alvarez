const { body } = require("express-validator");
const User = require("../models/mongoose/UsuarioModel.js");

const numberOfValidCharacters = {
  MIN: 3,
  MAX: 60,
  PASS_MIN: 8,
  PASS_MAX: 72,
  EMAIL_MAX: 254,
  URL_MAX: 2048,
};

// Letras (incluidas acentuadas), números, punto, guion y guion bajo.
const USERNAME_REGEX = /^[\p{L}\p{N}._-]+$/u;
//valida los campos al crear usuario
const userFieldValidations = [
  //fistname
  body("firstname")
    .trim()
    .notEmpty()
    .withMessage("El nombre es obligatorio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `El nombre debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.MAX })
    .withMessage(
      `El nombre debe tener como MAX ${numberOfValidCharacters.MAX}  caracteres.`
    ),
  //lastname
  body("lastname")
    .trim()
    .notEmpty()
    .withMessage("El apellido es obligatorio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `El apellido debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.MAX })
    .withMessage(
      `El apellido debe tener como MAX ${numberOfValidCharacters.MAX}  caracteres.`
    ),
  //username
  body("username")
    .trim()
    .notEmpty()
    .withMessage("El nombre de usuario es obligatorio.")
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `El nombre debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.MAX })
    .withMessage(
      `El nombre de usuario debe tener como MAX ${numberOfValidCharacters.MAX}  caracteres.`
    )
    .matches(USERNAME_REGEX)
    .withMessage(
      "El nombre de usuario solo puede tener letras, números, punto, guion y guion bajo."
    )
    .custom((value) => {
      return User.findOne({ userName: value }).then((user) => {
        if (user) {
          return Promise.reject("el nombre de usuario ya esta en uso");
        }
      });
    }),
  //email
  body("email")
    .trim()
    .notEmpty()
    .withMessage("El email es obligatorio.")
    .isEmail()
    .withMessage("El email no es valido.")
    .isLength({ max: numberOfValidCharacters.EMAIL_MAX })
    .withMessage(
      `El email no puede tener más de ${numberOfValidCharacters.EMAIL_MAX} caracteres.`
    )
    .custom((value) => {
      return User.findOne({ email: value }).then((user) => {
        if (user) {
          return Promise.reject("el email ya esta en uso");
        }
      });
    }),
  //password (no se recorta: los espacios pueden ser parte de la contraseña)
  body("password")
    .notEmpty()
    .withMessage("la contraseña no puede estar vacia.")
    .isLength({ min: numberOfValidCharacters.PASS_MIN })
    .withMessage(
      `La contraseña debe tener al menos ${numberOfValidCharacters.PASS_MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.PASS_MAX })
    .withMessage(
      `La contraseña no puede tener más de ${numberOfValidCharacters.PASS_MAX} caracteres.`
    ),
  //avatar url
  body("avatarURL")
    .trim()
    .optional({ checkFalsy: true })
    .isLength({ max: numberOfValidCharacters.URL_MAX })
    .withMessage("La URL del avatar es demasiado larga.")
    .isURL({ protocols: ["http", "https"], require_protocol: true })
    .withMessage("invalid url"),
];

//valida los campos al editar usuario
const editUserFieldValidations = [
  body("firstname")
    .optional()
    .trim()
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `El nombre debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.MAX })
    .withMessage(
      `El nombre debe tener como MAX ${numberOfValidCharacters.MAX} caracteres.`
    ),
  body("lastname")
    .optional()
    .trim()
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `El apellido debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.MAX })
    .withMessage(
      `El apellido debe tener como MAX ${numberOfValidCharacters.MAX} caracteres.`
    ),
  body("username")
    .optional()
    .trim()
    .isLength({ min: numberOfValidCharacters.MIN })
    .withMessage(
      `El nombre de usuario debe tener al menos ${numberOfValidCharacters.MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.MAX })
    .withMessage(
      `El nombre de usuario debe tener como MAX ${numberOfValidCharacters.MAX} caracteres.`
    )
    .matches(USERNAME_REGEX)
    .withMessage(
      "El nombre de usuario solo puede tener letras, números, punto, guion y guion bajo."
    ),
  body("email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("El email no es valido.")
    .isLength({ max: numberOfValidCharacters.EMAIL_MAX })
    .withMessage(
      `El email no puede tener más de ${numberOfValidCharacters.EMAIL_MAX} caracteres.`
    ),
  body("avatarURL")
    .trim()
    .optional({ checkFalsy: true })
    .isLength({ max: numberOfValidCharacters.URL_MAX })
    .withMessage("La URL del avatar es demasiado larga.")
    .isURL({ protocols: ["http", "https"], require_protocol: true })
    .withMessage("invalid url"),
];

//valida al cambiar la contraseña de un usuario
const editPasswordFieldValidations = [
  body("currentPassword")
    .notEmpty()
    .withMessage("La contraseña actual es obligatoria."),
  body("newPassword")
    .notEmpty()
    .withMessage("La nueva contraseña es obligatoria.")
    .isLength({ min: numberOfValidCharacters.PASS_MIN })
    .withMessage(
      `La nueva contraseña debe tener al menos ${numberOfValidCharacters.PASS_MIN} caracteres.`
    )
    .isLength({ max: numberOfValidCharacters.PASS_MAX })
    .withMessage(
      `La nueva contraseña no puede tener más de ${numberOfValidCharacters.PASS_MAX} caracteres.`
    ),
];

module.exports = {
  userFieldValidations,
  editUserFieldValidations,
  editPasswordFieldValidations,
};
