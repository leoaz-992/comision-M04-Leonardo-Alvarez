import { useParams} from "react-router"
import { Card} from 'react-bootstrap';
import Image from 'react-bootstrap/Image';
import { usePost } from "../context/postContext";
import { resolveImageUrl } from "../api/axios";
import { useEffect } from "react";
import { useAuth } from "../context/authContext";
import ComentsCard from "../components/ComentsCard";
import { Link } from "react-router";
import ModalComment from "../components/ModalComment";
import ButtonClose from "../components/ButtonClose"

function ViewOnePost() {
  const params =useParams();
  const { isAuthenticated} =useAuth();
  const {postList, getPosts, getAllComments, comments} = usePost();

  
  useEffect(()=>{
    getPosts();
    getAllComments();
  },[])

  const postId= params.id;

  const post = postList.find(p => p._id === postId);

  let datePost, title, description, autorPost;

  //los datos del post
  
  const commentsOfPost = comments.filter(item => item.post && item.post._id === postId);

  if (post) {
   datePost =
  new Date(post.createdAt).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour12:"",
    hour:"numeric",
    minute:"numeric"
  })
   title= post.title;
   description= post.description;

   autorPost= post?.autorData?.userName;
  }

  return (
    <>
    {post?(
      <div className="row pt-4 pt-md-5 justify-content-center">
        <div className='col-12 col-lg-9 col-xl-8 px-3 py-2'>
    <Card className='postCard'>
      <Card.Header className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-0 mx-0">
        <div className="ps-2"><strong>{autorPost}</strong> agregó</div>
      <div className="pe-2"><ButtonClose textOverlay="Cerrar"/></div>
      </Card.Header>
      <Card.Body>
        <Image
          className="p-2 post-image-full"
          src={resolveImageUrl(post.imageURL)}
          alt={title ? `Imagen de la publicación ${title}` : "Imagen de la publicación"}
          fluid
        />
        <Card.Title className='titlePost'>{title}</Card.Title>
        <Card.Text className='fw-lighter ps-2 mb-0'>
        {description}
        </Card.Text>
        <ComentsCard content={commentsOfPost}/> 
      </Card.Body>
      <Card.Footer className="text-muted align-items-center d-flex flex-wrap justify-content-between gap-2">
        <div className=''>
          {datePost}
        </div>
      {isAuthenticated?(
          <div className='d-grid gap-2'>
          <ModalComment title={title} postId={postId}/>
          </div>
        ):(
          <div className="d-flex flex-wrap align-items-center gap-2">
          <span>Para comentar</span>
          <Link className='linkText' to={`/login`}>iniciá sesión</Link></div>
        )}
      </Card.Footer>
    </Card>
      </div>
    </div>
    ):(
      <h1 className="text-center">No se encontro el post</h1>
    )}
    </>
  )
}

export default ViewOnePost