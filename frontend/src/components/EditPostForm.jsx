import { Form, Button, Alert } from "react-bootstrap";
import Image from 'react-bootstrap/Image';

import { useNavigate } from "react-router";
import { useState, useEffect } from 'react';
import { useForm } from "react-hook-form";
import {useAuth} from "../context/authContext";
import { usePost } from "../context/postContext";
import {Message} from "./Message";
import ButtonClose from "./ButtonClose";
import { resolveImageUrl } from "../api/axios";
import {
  MAX_FILE_SIZE,
  ALLOWED_IMAGE_TYPES,
  IMAGE_ACCEPT,
} from "../config/images.js";


// eslint-disable-next-line react/prop-types
function EditPostForm({idPost}) {
  
  const REDIRECT_TO ="/perfil";

  const { user } = useAuth();
  const {post,getOnePost, errorPost, updatePost} = usePost();
  const navigate = useNavigate();
  const [message,setMessage]=useState("")
  const [formError, setFormError] = useState("")
  const [preview, setPreview] = useState("")

  useEffect(() => {
    const fetchPost = async () => {
        await getOnePost(idPost);
    };
    fetchPost();
}, [idPost]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },  
  } = useForm();

  const imageFile = watch("image")?.[0];

  useEffect(() => {
    
    if (post) {
        setValue('title', post.title);
        setValue('description', post.description);
        setValue('imageURL', post.imageURL);
    }
}, [post]);

  // Vista previa de la nueva imagen elegida.
  useEffect(() => {
    if (!imageFile) {
      setPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(imageFile);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);


  const submitPost = async (data) => {
    setFormError("");

    if(post.autorName._id!== user.id){
      setFormError("No puedes modificar este post.")
      return
    }

    const file = data.image?.[0];

    // Validación en el cliente para dar feedback inmediato.
    if (file) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setFormError("Formato no permitido. Usá JPG, JPEG, WebP o PNG.");
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setFormError("La imagen supera el límite de 5 MB.");
        return;
      }
    }

    const formData = new FormData();
    formData.append("id", idPost);
    formData.append("autor", post.autorName._id);
    formData.append("title", data.title);
    formData.append("description", data.description);

    if (file) {
      formData.append("image", file);
    } else {
      formData.append("imageURL", data.imageURL?.trim() || post.imageURL || "");
    }

    try {
      const res = await updatePost(formData);
      if(res?.status === 200){
        setMessage(""); 
        setMessage(res?.data.mensaje);
        setTimeout(() => {
          navigate(REDIRECT_TO); // Navega a la página de inicio
        }, 600);
      }
    } catch (error) {
      console.log(error)
      setFormError("No se pudo actualizar la publicación.")
    }
  };
  


  return (
    <>
      {errorPost.length!=0?(<Message message={errorPost[0]}/>):("")}
      {formError?(<Message message={formError}/>):("")}
      {message?(<Alert variant="success" onClose={() => setMessage("")} dismissible>
        <Alert.Heading>{message}</Alert.Heading>
  
      </Alert>):("")}
      
      <Form className="formLogin" 
      onSubmit={handleSubmit(submitPost)}>
        <div className="row justify-content-end pe-2">
            <ButtonClose textOverlay="Cerrar" redirectTo={REDIRECT_TO}/>
        </div>
        <Form.Group className="mb-3" controlId="title">
          <Form.Label>Titulo de la publicacion.</Form.Label>
          <Form.Control type="text" placeholder="Ingrese un titulo." {...register("title",{required:true})} />
          {errors.title && (
          <p className="text-danger">Ingrese un titulo.</p>
        )}
        </Form.Group>
        <Form.Group className="mb-3" controlId="description" >
          <Form.Label>Descripcion:</Form.Label>
          <Form.Control as="textarea" rows={3} {...register("description",{ required: true })} />
          {errors.description && (
          <p className="text-danger">Ingrese una descripcion.</p>
        )}
        </Form.Group>
          {post?.imageURL?(
          <div>
            <h6 className="form-label">Imagen actual</h6>
            <Image
              className="p-2"
              src={resolveImageUrl(post.imageURL)}
              alt={`Imagen actual de la publicación ${post.title}`}
              fluid
              thumbnail
              style={{ maxHeight: "240px", objectFit: "contain" }}
            />
          </div>
          ):("")}
        <Form.Group className="mb-3" controlId="image">
          <Form.Label>Reemplazar imagen:</Form.Label>
          <Form.Control
            type="file"
            accept={IMAGE_ACCEPT}
            {...register("image")}
          />
          <Form.Text className="text-muted">
            Formatos: JPG, JPEG, WebP o PNG. Máximo 5 MB. Si no elegís un archivo, se conserva la imagen actual.
          </Form.Text>
          {preview && (
            <Image
              src={preview}
              thumbnail
              fluid
              alt="Vista previa de la imagen seleccionada"
              className="mt-3"
              style={{ maxHeight: "240px", objectFit: "contain" }}
            />
          )}
        </Form.Group>
        <Form.Group className="mb-3" controlId="imageURL">
          <Form.Label>O pegá la URL de una imagen:</Form.Label>
          <Form.Control type="text" placeholder="https://..." {...register("imageURL")} />
        </Form.Group>
        <div className="d-grid gap-2 mt-5">
          <Button variant="outline-success" type="Submit" size="lg"> Editar publicacion</Button>
        </div>
      </Form>
    </>
  )
}

export default EditPostForm
