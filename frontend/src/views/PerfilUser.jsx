import { useAuth } from "../context/authContext";
import { usePost } from "../context/postContext";
import PostPerfil from "../components/PostPerfil";
import { Link } from "react-router";
import { useEffect, useMemo } from "react";
import CommentInPost from "../components/CommentInPost"
import DeleteButtom from "../components/DeleteButtom";


function PerfilUser() {
  const { user } = useAuth();
  const {postList,comments, getPosts,getAllComments,deleteComment,deletePost} = usePost();

  useEffect(() => {
    getPosts();
    getAllComments();
  }, []);


  const sortedPosts = useMemo(() => {
    return [...postList].sort((a, b) => b.createdAt - a.createdAt);
  }, [postList]);

  let filteredPosts = useMemo(() => {
    return sortedPosts.filter(post => post.autorData._id === user?.id);
  }, [sortedPosts, user]);

  const filteredComments = useMemo(() => {
    return comments.filter(comm=> comm.autor._id === user?.id);
  }, [comments, user]);

  const deletePostid =async(postId)=>{
    const res= await deletePost(postId)
    if(res){
      alert(res.data.mensaje)
    }
  }

  return (
    <div className="row g-4 justify-content-evenly mt-3">
      <div className="col-12 col-lg-7">
        <h2 className="text-center textTitle">Tus publicaciones</h2>
        <section className='mb-4'>
        {filteredPosts?.length===0?(
        <>
          <h3 className="text-center my-3 empty-state">No hay publicaciones para mostrar.</h3>
          <div className="text-center">
            <Link className="btn btn-info" to={"/crear-post"}>Creá una publicación</Link>
          </div>
        </>
      ):( filteredPosts.map((post)=>(
        <PostPerfil post={post} deletePostid={deletePostid} key={post._id}/>
      )))}
        </section>
      </div>
      <div className="col-12 col-lg-5 perfil-sidebar">
        <h2 className="text-center textTitle">Tus comentarios</h2>
        {filteredComments && filteredComments.length === 0?(
          <p className="text-center empty-state">Todavía no hiciste comentarios.</p>
        ):(
              filteredComments.map((comment)=>(
                <div className="d-flex align-items-start gap-2" key={comment._id}>
                  <div className="flex-grow-1">
                    <CommentInPost  comment={comment}/>
                  </div>
                  <DeleteButtom idDelete={comment._id} deleteThis={deleteComment}/>
                </div>
              ))
            )}
      </div>
    </div>
  )
}

export default PerfilUser