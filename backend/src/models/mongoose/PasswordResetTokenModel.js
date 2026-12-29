const { Schema, model, Types } = require("mongoose");

const PasswordResetTokenSchema = new Schema({
  usuario: {
    type: Types.ObjectId,
    ref: "Usuario",
    required: true,
    index: true,
  },
  tokenHash: {
    type: String,
    required: true,
    unique: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  usedAt: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// MongoDB elimina los documentos vencidos mediante este índice TTL.
PasswordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

PasswordResetTokenSchema.statics.findLatestForUser = function (userId) {
  return this.findOne({ usuario: userId }).sort({ createdAt: -1 });
};

const PasswordResetTokenModel = model(
  "PasswordResetToken",
  PasswordResetTokenSchema
);

module.exports = PasswordResetTokenModel;
