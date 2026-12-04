const { model } = require("mongoose");
const PostModel = require("../../models/mongoose/postModel.js");
const User = require("../../models/mongoose/UsuarioModel.js");
const Comment = require("../../models/mongoose/comentarioModel.js");
const {
  saveImage,
  deleteLocalImage,
} = require("../../utils/imageStorage.js");
const { isOwner } = require("../../utils/authz.js");

const PostsController = {};

// get Listposts
PostsController.getAllPosts = async (req, res) => {
  try {
    const listaPosts = await PostModel.find().populate("autor", {
      userName: 1,
      firstName: 1,
      lastName: 1,
    });

    return res.json(
      listaPosts.map((post) => ({
        _id: post._id,
        title: post.title,
        description: post.description,
        imageURL: post.imageURL,
        createdAt: post.createdAt,
        autorData: post.autor,
      }))
    );
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno",
      error: error,
    });
  }
};

//obtener posts de un autor
PostsController.getAllPostsOfAutor = async (req, res) => {
  try {
    const userName = req.params.username;
    const userFind = await User.findOne({ userName: userName });

    if (!userFind) {
      return res.status(404).json({ mensaje: "No se encontró el usuario." });
    }

    const listaPosts = await PostModel.find({ autor: userFind._id });

    return res.json(listaPosts);
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno",
      error: error,
    });
  }
};

// obtener post
PostsController.getPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const postEncontrado = await PostModel.findById(postId).populate("autor", {
      userName: 1,
      firstName: 1,
      lastName: 1,
    });

    if (!postEncontrado) {
      return res.status(404).json({ mensaje: "No se encontró el post." });
    }

    return res.json({
      _id: postEncontrado._id,
      title: postEncontrado.title,
      description: postEncontrado.description,
      imageURL: postEncontrado.imageURL,
      createdAt: postEncontrado.createdAt,
      autorName: postEncontrado.autor,
    });
  } catch (error) {
    let mensaje = "Ocurrió un error interno al intentar obtener el post";

    if (error.kind === "ObjectId") {
      mensaje = "No se pudo obtener el post";
    }

    return res.status(500).json({
      mensaje: mensaje,
      error: error,
    });
  }
};

// Crear Post
PostsController.createPost = async (req, res) => {
  const { title, description, imageURL } = req.body;
  let savedImage = null;

  try {
    let finalImageURL = imageURL;

    // Si se subió un archivo, tiene prioridad sobre la URL.
    if (req.imageFile) {
      savedImage = await saveImage(req.imageFile);
      finalImageURL = savedImage.imageURL;
    }

    const newPost = new PostModel({
      autor: req.user.id,
      title: title,
      description: description,
      imageURL: finalImageURL,
    });

    await newPost.save();

    return res.json({
      mensaje: "Post creado con éxito",
      imageURL: finalImageURL,
    });
  } catch (error) {
    // Si la imagen ya se guardó pero falló el guardado del post, se limpia.
    if (savedImage) {
      await deleteLocalImage(savedImage.imageURL);
    }

    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar crear el post",
      error: error,
    });
  }
};

// Editar Post
PostsController.editPost = async (req, res) => {
  let savedImage = null;

  try {
    const { id, title, description, imageURL } = req.body;

    const postFound = await PostModel.findById(id);

    if (!postFound) {
      return res.status(404).json({ mensaje: "No se encontró el post." });
    }

    // El autor real del post debe coincidir con el usuario del token.
    if (!isOwner(postFound, req.user.id)) {
      return res
        .status(403)
        .json({ mensaje: "No puedes editar el post si no eres el autor." });
    }

    // Si no llega una imagen nueva ni una URL, se conserva la imagen actual.
    let finalImageURL = imageURL || postFound.imageURL;

    if (req.imageFile) {
      savedImage = await saveImage(req.imageFile);
      finalImageURL = savedImage.imageURL;
    }

    await PostModel.findByIdAndUpdate(id, {
      title: title,
      description: description,
      imageURL: finalImageURL,
    });

    // Solo se borra la imagen anterior si realmente fue reemplazada.
    if (savedImage && postFound.imageURL !== finalImageURL) {
      await deleteLocalImage(postFound.imageURL);
    }

    return res.json({
      mensaje: "Post actualizado con éxito",
      imageURL: finalImageURL,
    });
  } catch (error) {
    if (savedImage) {
      await deleteLocalImage(savedImage.imageURL);
    }

    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar editar el Post",
      error: error,
    });
  }
};

// Eliminar Post
PostsController.deletePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const postFound = await PostModel.findById(postId);

    if (!postFound) {
      return res.status(404).json({ mensaje: "No se encontró el post." });
    }

    if (!isOwner(postFound, req.user.id)) {
      return res
        .status(403)
        .json({ mensaje: "No puedes eliminar un post que no es tuyo." });
    }

    await Comment.deleteMany({ post: postId });

    await PostModel.findByIdAndDelete(postId);

    // Se borra también el archivo local asociado, si existe.
    await deleteLocalImage(postFound.imageURL);

    return res.json({ mensaje: "Post eliminado con éxito" });
  } catch (error) {
    return res.status(500).json({
      mensaje: "Ocurrió un error interno al intentar eliminar el Post",
      error: error,
    });
  }
};

module.exports = PostsController;
