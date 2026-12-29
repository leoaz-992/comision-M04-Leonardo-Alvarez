const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/mongoose/UsuarioModel.js");
const createAccessToken = require("../config/jwt.js");
const {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  getClearSessionCookieOptions,
  deriveCsrfToken,
} = require("../config/session.js");
const { normalizeTokenVersion } = require("../utils/tokenVersion.js");

const AutenticacionController = {};

const TOKEN_SECRET_KEY = process.env.JWT_SECRET_KEY;

AutenticacionController.registrarUsuario = async (req, res) => {
  try {
    const { firstname, lastname, username, email, password, avatarURL } =
      req.body;

    // verifica q el email no exista en la base de datos
    const userFound = await User.findOne({ email });
    if (userFound) {
      return res.status(409).json({
        message: "No se pudo completar el registro.",
      });
    }
    //encripta la contraseña
    const passwordHash = await bcrypt.hash(password, 12);
    //crea un nuevo usuario
    const newUser = new User({
      firstName: firstname,
      lastName: lastname,
      userName: username,
      email: email,
      password: passwordHash,
      avatarURL: avatarURL,
    });
    //lo guarda en la base de datos
    const userSaved = await newUser.save();

    const token = await createAccessToken({
      id: userSaved._id,
      username: userSaved.userName,
      tokenVersion: normalizeTokenVersion(userSaved.tokenVersion),
    });
    //crea una cookie y guarda el token
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    res.json({
      id: userSaved._id,
      username: userSaved.userName,
      email: userSaved.email,
      avatarUser: userSaved.avatarURL,
      csrfToken: deriveCsrfToken(token),
      message: "usuario registrado correctamente.",
    });
  } catch (error) {
    res.status(500).json({ message: "Ocurrió un error interno." });
  }
};

AutenticacionController.loginUsuario = async (req, res) => {
  try {
    const { email, password } = req.body;
    //busca un usuario con el email
    const userFound = await User.findOne({ email });

    // Mismo mensaje para usuario inexistente y contraseña incorrecta para no
    // filtrar qué cuentas existen.
    if (!userFound) {
      return res.status(401).json({ message: "Credenciales inválidas." });
    }
    //verifica la contraseña
    const isMatch = await bcrypt.compare(password, userFound.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Credenciales inválidas." });
    }
    // crea un token
    const token = await createAccessToken({
      id: userFound._id,
      username: userFound.userName,
      tokenVersion: normalizeTokenVersion(userFound.tokenVersion),
    });
    //crea una cookie con el token
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

    res.json({
      id: userFound._id,
      username: userFound.userName,
      email: userFound.email,
      avatarUser: userFound.avatarURL,
      csrfToken: deriveCsrfToken(token),
      message: "usuario logueado exitosamente.",
    });
  } catch (error) {
    return res.status(500).json({ message: "Ocurrió un error interno." });
  }
};

//verifica el token
AutenticacionController.verifyToken = async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) return res.send(false);

  try {
    const decoded = jwt.verify(token, TOKEN_SECRET_KEY);

    const userFound = await User.findById(decoded.id);
    const sessionVersion = normalizeTokenVersion(decoded.tokenVersion);
    const userVersion = normalizeTokenVersion(userFound?.tokenVersion);

    if (!userFound || sessionVersion !== userVersion) {
      res.clearCookie(SESSION_COOKIE_NAME, getClearSessionCookieOptions());
      return res.sendStatus(401);
    }

    return res.json({
      id: userFound._id,
      username: userFound.userName,
      email: userFound.email,
      avatarUser: userFound.avatarURL,
      csrfToken: deriveCsrfToken(token),
    });
  } catch {
    // Token vencido, inválido o usuario eliminado: se limpia la cookie para
    // que el frontend no reintente con una sesión que ya no sirve.
    res.clearCookie(SESSION_COOKIE_NAME, getClearSessionCookieOptions());
    return res.sendStatus(401);
  }
};

//cierra sesion
AutenticacionController.logout = async (req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, getClearSessionCookieOptions());
  // Borra también almacenamiento y caché del origen de la API.
  res.setHeader("Clear-Site-Data", '"cookies", "storage", "cache"');
  return res.sendStatus(200);
};

module.exports = AutenticacionController;
