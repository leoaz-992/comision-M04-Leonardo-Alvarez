const { Schema, model } = require("mongoose");

const UsuarioSchema = new Schema({
  firstName: {
    type: String,
    required: true,
    minLength: 3,
    maxLength: 60,
  },
  lastName: {
    type: String,
    required: true,
    minLength: 3,
    maxLength: 60,
  },
  userName: {
    type: String,
    required: true,
    unique: true,
    minLength: 3,
    maxLength: 60,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  avatarURL: String,
  tokenVersion: {
    type: Number,
    default: 0,
    min: 0,
  },
});

// Búsqueda de email sin distinguir mayúsculas/minúsculas (collation de MongoDB).
UsuarioSchema.statics.findByEmailCaseInsensitive = function (email) {
  return this.findOne({ email }).collation({ locale: "en", strength: 2 });
};

const UsuarioModel = model("Usuario", UsuarioSchema);

module.exports = UsuarioModel;
