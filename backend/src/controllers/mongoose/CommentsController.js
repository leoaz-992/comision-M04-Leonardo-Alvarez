const CommentModel = require("../../models/mongoose/comentarioModel.js");
const { isOwner } = require("../../utils/authz.js");

const CommentsController = {};

CommentsController.getAllComments = async (req, res) => {
  try {
    const listaComments = await CommentModel.find()
      .populate("autor", {
        userName: 1,
        firstName: 1,
        lastName: 1,
      })
      .populate("post", {
        title: 1,
        _id: 1,
      });

    return res.json(listaComments);
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno",
      error: error,
    });
  }
};

// get ListComments de un post
CommentsController.getCommentsOfPost = async (req, res) => {
  try {
    const postId = req.params.postId;
    const listaComments = await CommentModel.find({ post: postId })
      .populate("autor", {
        userName: 1,
        firstName: 1,
        lastName: 1,
      })
      .populate("post", {
        title: 1,
      });

    return res.json(listaComments);
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno",
      error: error,
    });
  }
};

// Crear Comment
// El autor sale siempre del token, nunca del body.
CommentsController.createComment = async (req, res) => {
  try {
    const { comment, post } = req.body;

    const newComment = new CommentModel({
      post: post,
      comment: comment,
      autor: req.user.id,
    });

    await newComment.save();

    return res.json({ mensaje: "comentario creado con éxito" });
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar crear el comentario.",
      error: error,
    });
  }
};

// Editar Comment
// Solo el autor del comentario puede editarlo.
CommentsController.editComment = async (req, res) => {
  try {
    const { id, comment } = req.body;

    const commentFound = await CommentModel.findById(id);

    if (!commentFound) {
      return res.status(404).json({ mensaje: "Comentario no encontrado." });
    }

    if (!isOwner(commentFound, req.user.id)) {
      return res.status(403).json({
        mensaje: "No puedes editar un comentario que no es tuyo.",
      });
    }

    commentFound.comment = comment;
    await commentFound.save();

    return res.json({ mensaje: "Comment actualizado con éxito" });
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar editar el Comment",
      error: error,
    });
  }
};

// Eliminar Comment
// Solo el autor del comentario puede eliminarlo.
CommentsController.deleteComment = async (req, res) => {
  try {
    const { id } = req.body;

    const commentFound = await CommentModel.findById(id);

    if (!commentFound) {
      return res.status(404).json({ mensaje: "Comentario no encontrado." });
    }

    if (!isOwner(commentFound, req.user.id)) {
      return res.status(403).json({
        mensaje: "No puedes eliminar un comentario que no es tuyo.",
      });
    }

    await commentFound.deleteOne();

    return res.json({ mensaje: "Comment eliminado con éxito" });
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar eliminar el comentario.",
      error: error,
    });
  }
};

module.exports = CommentsController;
