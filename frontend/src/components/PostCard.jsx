import { Card} from 'react-bootstrap';
import Image from 'react-bootstrap/Image';
import { Link } from "react-router";
import { resolveImageUrl } from "../api/axios";
import{ useAuth } from '../context/authContext';
import { usePost } from'../context/postContext';
import ComentsCard from './ComentsCard';
import ModalComment from './ModalComment';

// eslint-disable-next-line react/prop-types
function Post({post}) {
  const {isAuthenticated} =useAuth();
  const {comments} =usePost();
  


  
  //los datos del post
  // eslint-disable-next-line react/prop-types
  const postId = post._id;
  
  const commentsOfPost = comments.filter(item => item?.post?._id === postId);

  const datePost =
  // eslint-disable-next-line react/prop-types
  new Date(post.createdAt).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour12:"",
    hour:"numeric",
    minute:"numeric"
  })
  // eslint-disable-next-line react/prop-types
  const title= post.title;
  // eslint-disable-next-line react/prop-types
  const description= post.description;

  // eslint-disable-next-line react/prop-types
  const imagePost = resolveImageUrl(post?.imageURL)

  // eslint-disable-next-line react/prop-types
  const autorPost= post?.autorData?.userName;

  return (
    <>
    <Card className='postCard'>
      <Card.Header className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-0 mx-0">
        <div className="ps-2"><strong>{autorPost}</strong> agregó</div>
      </Card.Header>
      <Card.Body>
        <Card.Title className='titlePost'>{title}</Card.Title>
        <Card.Text className='fw-lighter ps-2 mb-0'>
          
        {description}
        </Card.Text>
        <Image
          className="p-2"
          src={imagePost}
          alt={title ? `Imagen de la publicación ${title}` : "Imagen de la publicación"}
          fluid
        />
        <ComentsCard content={commentsOfPost}/> 
      </Card.Body>
      <Card.Footer className="text-muted align-items-center d-flex flex-wrap justify-content-between gap-2">
        <div className=''>
          {datePost}
        </div>
      {isAuthenticated?(
          <div className='d-grid gap-2'>
          <ModalComment title={title} postId={postId}/>
          <Link className='mx-1 btn btn-secondary btn-sm' to={`/post/${postId}`}>Ver el post completo</Link>
          </div>
        ):(
          
          <Link className='mx-1 btn btn-secondary btn-sm' to={`/post/${postId}`}>Ver el post completo</Link>
        )}
      </Card.Footer>
    </Card>
    </>
  )
}

export default Post