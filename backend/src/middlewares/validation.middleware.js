const { body, param, validationResult } = require("express-validator");
const User = require("../models/mongoose/UsuarioModel.js");
const { RESET_TOKEN_REGEX } = require("../utils/passwordReset.js");

//validar login
const loginFieldValidations = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("El email es obligatorio.")
    .isEmail()
    .withMessage("El email no es valido."),
  // No se recorta la contraseña: los espacios pueden ser parte de ella.
  body("password")
    .notEmpty()
    .withMessage("la contraseña no puede estar vacia."),
];

const forgotPasswordFieldValidations = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("El email es obligatorio.")
    .isEmail()
    .withMessage("El email no es valido.")
    .isLength({ max: 254 })
    .withMessage("El email no puede tener más de 254 caracteres."),
];

const resetPasswordFieldValidations = [
  body("token")
    .trim()
    .notEmpty()
    .withMessage("El token es obligatorio.")
    .matches(RESET_TOKEN_REGEX)
    .withMessage("El token no es válido."),
  body("newPassword")
    .notEmpty()
    .withMessage("La nueva contraseña es obligatoria.")
    .isLength({ min: 8 })
    .withMessage("La nueva contraseña debe tener al menos 8 caracteres.")
    .isLength({ max: 72 })
    .withMessage("La nueva contraseña no puede tener más de 72 caracteres."),
];

const paramsValidator = [
  param("username")
    .optional()
    .custom(async (value) => {
      const user = await User.findOne({ userName: value });
      if (!user) {
        return Promise.reject("no existe el usuario");
      }
    }),
  param("postId").optional().isMongoId().withMessage("no es un id valido"),
];

const validErrorManager = (req, res, next) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res
      .status(400)
      .json({ mensaje: errores.errors.map((error) => error.msg) });
  }
  next();
};

module.exports = {
  loginFieldValidations,
  forgotPasswordFieldValidations,
  resetPasswordFieldValidations,
  paramsValidator,
  validErrorManager,
};
