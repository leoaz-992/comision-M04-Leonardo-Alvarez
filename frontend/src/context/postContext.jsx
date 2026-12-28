import { createContext, useContext, useEffect, useState } from "react";
import {getPostRequest, createPostRequest,
getAllPostsOfAutorRequest,
getAllPostsRequest,
deletePostRequest,
editPostRequest} from "../api/post";
import { getAllCommentsRequest,
  getAllCommentOfPostRequest,
  createCommentRequest,
  deleteCommentRequest,
  editCommentRequest } from "../api/coment"

const PostContext = createContext();

// Normaliza los errores del backend a un array de mensajes.
const getErrorMessage = (error, fallback) => {
  const message = error?.response?.data?.mensaje;
  if (Array.isArray(message)) return message;
  if (typeof message === "string") return [message];
  return [fallback];
};

export const usePost = () => {
  const context = useContext(PostContext);
  if (!context) throw new Error("usePost must be used within a PostProvider");
  return context;
};

// eslint-disable-next-line react/prop-types
export function PostProvider({ children }) {
  const [postList, setPostList]       = useState([]);
  const [post, setPost]               = useState({})
  const [errorPost, setErrorPost]     = useState([]);
  const [comments, setComments]       = useState([]);
  const [errorComment,setErrorComment]= useState([]);


  useEffect(() => {
    if (errorPost.length > 0) {
      const timer = setTimeout(() => {
        setErrorPost([]);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [errorPost]);

  useEffect(() => {
    if (errorComment.length > 0) {
      const timer = setTimeout(() => {
        setErrorComment([]);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [errorComment]);


  const getPosts = async () => {
    try {
      const resp = await getAllPostsRequest();
      setPostList(Array.isArray(resp) ? resp : []);
    } catch (error) {
      setErrorPost(error)
    }
  };

  const getPostsOfAuthor = async (username) => {
    try {
      const resp = await getAllPostsOfAutorRequest(username);
    setPostList(resp)
    } catch (error) {
      setErrorPost(error)
    }
    
  };

  const getOnePost =async(id)=>{
    try {
      const onePost = await getPostRequest(id);
      if(onePost.data){
        setPost(onePost.data);
      }
      return onePost.data
    } catch (error) {
      setErrorPost(getErrorMessage(error, "No se pudo obtener la publicación."))
      return null;
    }
  }

  
  const createPost = async (post) => {
    try {
      const res = await createPostRequest(post);
      setErrorPost([]);
      return res;
    } catch (error) {
      setErrorPost(getErrorMessage(error, "No se pudo crear la publicación."))
      return null;
    }
  };


  const updatePost = async (postedit) => {
    try {
      const  resp = await editPostRequest(postedit)
      setErrorPost([]);
      return resp
    } catch (error) {
      setErrorPost(getErrorMessage(error, "No se pudo actualizar la publicación."))
      return null
    }
  };

  const deletePost = async (id) => {
    try {
      const resp =await deletePostRequest(id)
      if(resp){
        const newListPost= postList.filter(post=>{
          return post._id !== id
        })
        setPostList(newListPost)
      }
      return resp
    } catch (error) {
      setErrorPost(error.response.data.mensaje)
    }
  };

//!-----comments request-----


  const getAllComments=()=>{
    getAllCommentsRequest()
      .then((response)=>setComments(Array.isArray(response) ? response : []))
      .catch((error)=>setErrorComment(error))
  }

  const getCommentsOfPost=(postId)=>{
    getAllCommentOfPostRequest(postId)
      .then((response)=>setComments(Array.isArray(response) ? response : []))
      .catch((error)=>setErrorComment(error));
  }

  const createComment=async (content)=>{
    try{
      const res = await createCommentRequest(content);
      return res;
    } catch (error) {
      console.log(error.response);
      setErrorComment(error.response.data.mensaje)
      return error.response.data.mensaje;
    }
  }

  const editComment = async (content)=>{
    try {
     const res= await editCommentRequest(content)
     console.log(res)
    } catch (error) {
      setErrorComment(error)
    }
  }

  const deleteComment = async (id)=>{
    try {
     const res= await deleteCommentRequest(id)
     if(res){
       const listComments = comments.filter(comment=>{
         return comment._id !== id
       })
      setComments(listComments)
     }
    } catch (error) {
      setErrorComment(error)
    }
  }


  return (
    <PostContext.Provider
      value={{
        post,
        postList,
        errorPost,
        comments,
        errorComment,
        getOnePost,
        getPosts,
        getPostsOfAuthor,
        deletePost,
        createPost,
        updatePost,
        getAllComments,
        getCommentsOfPost,
        createComment,
        editComment,
        deleteComment
      }}
    >
      {children}
    </PostContext.Provider>
  );
}