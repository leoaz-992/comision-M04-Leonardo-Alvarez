const autenticacionRouter = require("express").Router();
const { validErrorManager, loginFieldValidations} = require("../middlewares/validation.middleware.js");
const { userFieldValidations } = require("../middlewares/user.middleware.js");
const { originProtection } = require("../middlewares/csrf.middleware.js");

const {
  loginUsuario,
  registrarUsuario,
  logout,
  verifyToken,
} = require("../controllers/AuthController.js");

//registra un usuario
autenticacionRouter.post(
  "/registrar",
  originProtection,
  userFieldValidations,
  validErrorManager,
  registrarUsuario
);
//login usuario
autenticacionRouter.post(
  "/login",
  originProtection,
  loginFieldValidations,
  validErrorManager,
  loginUsuario
);
//logout (POST para que no sea un GET con efecto secundario)
autenticacionRouter.post("/logout", originProtection, logout);

//verificar token (se usa al cargar la app para obtener el token CSRF)
autenticacionRouter.post("/verificar-token", originProtection, verifyToken);

module.exports = autenticacionRouter;
