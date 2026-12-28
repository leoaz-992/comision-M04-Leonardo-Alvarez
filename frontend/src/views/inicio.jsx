import Post from '../components/PostCard';
import { useEffect } from "react";
import { Link } from "react-router";
import { usePost } from "../context/postContext";

const Inicio = () => {
  const {postList, getPosts,getAllComments} = usePost();
  

  useEffect(()=>{
  getPosts();
  getAllComments()
  },[])


// Ordena una copia por fecha de creación sin mutar el estado
  const sortedPosts = [...(postList ?? [])].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  return (
      <>
      <h1 className='text-center'>Todas las publicaciones</h1>
      <div className='row g-3 my-2'>
      {sortedPosts.length===0?(
        <div className="col-12 text-center">
          <h2 className="my-3 empty-state">No hay publicaciones para mostrar.</h2>
          <Link className="btn btn-info" to={"/crear-post"}>Creá una publicación</Link>
        </div>

      ):( sortedPosts.map((post,i)=>(
        <div key={i} className='col-12 col-xl-6 px-3 py-2'>
        <Post post={post} />
        </div>
      )) )}
    </div>
    </>
  )
}

export default Inicio;