const userRoutes = require("express").Router();
const auth = require("../middlewares/auth.middleware.js");
const {
  validErrorManager,
} = require("../middlewares/validation.middleware.js");
const {
  editUserFieldValidations,
  editPasswordFieldValidations,
} = require("../middlewares/user.middleware.js");
const {
  csrfProtection,
} = require("../middlewares/csrf.middleware.js");
const {
  editUser,
  editPasswordUser,
  deleteUser,
} = require("./../controllers/mongoose/UsuariosController.js");

// Editar password usuario (siempre sobre la cuenta del token)
userRoutes.patch(
  "/usuario",
  auth,
  csrfProtection,
  editPasswordFieldValidations,
  validErrorManager,
  editPasswordUser
);
//edit usuario (siempre sobre la cuenta del token)
userRoutes.put(
  "/usuario",
  auth,
  csrfProtection,
  editUserFieldValidations,
  validErrorManager,
  editUser
);
// Eliminar usuario (siempre sobre la cuenta del token)
userRoutes.delete("/usuario", auth, csrfProtection, deleteUser);

module.exports = userRoutes;
