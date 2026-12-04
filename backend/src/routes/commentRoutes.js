const commentRoutes = require("express").Router();
const {
  paramsValidator,
  validErrorManager,
} = require("../middlewares/validation.middleware.js");
const {
  commentFieldValidations,
  editcommentFieldValidations,
  deletecommentValidation,
} = require("../middlewares/comment.middleware.js");
const auth = require("../middlewares/auth.middleware.js");
const { csrfProtection } = require("../middlewares/csrf.middleware.js");
const {
  getAllComments,
  getCommentsOfPost,
  createComment,
  editComment,
  deleteComment,
} = require("./../controllers/mongoose/CommentsController.js");

//obtiene todos los comentarios de un post
commentRoutes.get("/all-comments",getAllComments);

commentRoutes.get(
  "/post/:postId/comments",
  paramsValidator,
  validErrorManager,
  getCommentsOfPost
);
//crea un comentario
commentRoutes.post(
  "/create-comment",
  auth,
  csrfProtection,
  commentFieldValidations,
  validErrorManager,
  createComment
);
//edita un comentario
commentRoutes.put(
  "/edit-comment",
  auth,
  csrfProtection,
  editcommentFieldValidations,
  validErrorManager,
  editComment
);
//borra un comentario
commentRoutes.delete(
  "/delete-comment",
  auth,
  csrfProtection,
  deletecommentValidation,
  validErrorManager,
  deleteComment
);

module.exports = commentRoutes;
