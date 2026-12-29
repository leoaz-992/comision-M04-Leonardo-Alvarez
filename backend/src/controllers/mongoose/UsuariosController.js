const bcrypt = require("bcryptjs");
const UsuarioModel = require("./../../models/mongoose/UsuarioModel.js");
const PostModel = require("../../models/mongoose/postModel.js");
const CommentModel = require("../../models/mongoose/comentarioModel.js");
const { deleteLocalImage } = require("../../utils/imageStorage.js");
const PasswordResetToken = require("../../models/mongoose/PasswordResetTokenModel.js");
const createAccessToken = require("../../config/jwt.js");
const { normalizeTokenVersion } = require("../../utils/tokenVersion.js");
const {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  deriveCsrfToken,
} = require("../../config/session.js");

const UsuariosController = {};

// Editar usuario
// El id sale siempre del token: un usuario solo puede editar su propio perfil.
UsuariosController.editUser = async (req, res) => {
  try {
    const { firstname, lastname, username, email, avatarURL } = req.body;

    const userUpdated = await UsuarioModel.findByIdAndUpdate(
      req.user.id,
      {
        firstName: firstname,
        lastName: lastname,
        userName: username,
        email: email,
        avatarURL: avatarURL,
      },
      { new: true, runValidators: true }
    );

    if (!userUpdated) {
      return res.status(404).json({ mensaje: "Usuario no encontrado." });
    }

    return res.json({ mensaje: "Usuario actualizado con éxito" });
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar editar el usuario",
    });
  }
};

// editar contraseña
// Exige la contraseña actual y guarda siempre un hash bcrypt.
UsuariosController.editPasswordUser = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const userFound = await UsuarioModel.findById(req.user.id);

    if (!userFound) {
      return res.status(404).json({ mensaje: "Usuario no encontrado." });
    }

    const isMatch = await bcrypt.compare(currentPassword, userFound.password);

    if (!isMatch) {
      return res
        .status(400)
        .json({ mensaje: "La contraseña actual no es correcta." });
    }

    userFound.password = await bcrypt.hash(newPassword, 12);
    // Revoca todas las sesiones existentes (TokenVersion deja de coincidir).
    userFound.tokenVersion = normalizeTokenVersion(userFound.tokenVersion) + 1;
    await userFound.save();

    // Los enlaces de recuperación pendientes también dejan de ser válidos.
    await PasswordResetToken.deleteMany({ usuario: userFound._id });

    // La sesión actual se renueva para no expulsar al usuario que cambió su
    // propia contraseña; las demás quedan invalidadas.
    const token = await createAccessToken({
      id: userFound._id,
      username: userFound.userName,
      tokenVersion: userFound.tokenVersion,
    });
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

    return res.json({
      mensaje: "Contraseña modificada con éxito",
      csrfToken: deriveCsrfToken(token),
    });
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar editar la contraseña",
    });
  }
};

// Eliminar usuario
// Solo puede eliminarse la propia cuenta. Se limpian posts, comentarios e imágenes.
UsuariosController.deleteUser = async (req, res) => {
  try {
    const userId = req.user.id;

    const posts = await PostModel.find({ autor: userId }).select(
      "_id imageURL"
    );
    const postIds = posts.map((post) => post._id);

    await CommentModel.deleteMany({
      $or: [{ autor: userId }, { post: { $in: postIds } }],
    });
    await PostModel.deleteMany({ autor: userId });

    const userDeleted = await UsuarioModel.findByIdAndDelete(userId);

    if (!userDeleted) {
      return res.status(404).json({ mensaje: "Usuario no encontrado." });
    }

    for (const post of posts) {
      await deleteLocalImage(post.imageURL);
    }

    return res.json({ mensaje: "Usuario eliminado con éxito" });
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar eliminar el usuario",
    });
  }
};

module.exports = UsuariosController;
