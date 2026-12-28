import { Link, useParams} from "react-router";
import EditPostForm from "../components/EditPostForm"
import { useEffect } from "react";
import { usePost } from "../context/postContext";
import { useAuth } from "../context/authContext";

function NotAuthorMessage() {
  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-10 col-lg-7 col-xl-6 mt-4 mt-md-5">
        <h2 className="text-center textTitle">No puedes editar este Post ya que no eres el autor</h2>
        <div className="text-center">
          <Link className='mx-1 btn btn-info btn-sm' to={`/perfil`}>Volver al perfil</Link>
        </div>
      </div>
    </div>
  );
}

// eslint-disable-next-line react/prop-types
function EditPostContent({ postId }) {
  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-10 col-lg-7 col-xl-6 mt-4 mt-md-5">
        <h1 className="text-center">Editar publicación</h1>
        <EditPostForm idPost={postId} />  
      </div>
    </div>
  );
}

function EditPost() {
  const params = useParams();
  const { user } = useAuth();
  const { post, getOnePost } = usePost();
  const postId = params.id;

  useEffect(() => {
    const fetchPost = async () => {
      await getOnePost(postId);
    };
    fetchPost();
  }, []);

  if (post && post?.autorName?._id !== user?.id) {
    return <NotAuthorMessage />;
  } else {
    return <EditPostContent postId={postId} />;
  }
}

export default EditPost;