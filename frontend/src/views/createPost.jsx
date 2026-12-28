import PostForm from "../components/PostForm";

function CreatePost() {

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-10 col-lg-7 col-xl-6 mt-4 mt-md-5">
      <h1 className="text-center">Creá tu publicación</h1>
          <PostForm />
      </div>
    </div>
  )
}

export default CreatePost;