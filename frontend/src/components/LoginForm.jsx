import { useEffect } from "react";
import { useAuth } from "../context/authContext";
import { Form, Col,Button } from "react-bootstrap";
import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import {Message} from "./Message";
const LoginForm =()=>{
  const {
    register,
    handleSubmit,
    formState: { errors: formErrors },
  } = useForm();

  const { signin, errors, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const onSubmit = (data) =>{
    signin(data);
  }
    

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, navigate]);

  return(
    <>
    <h1 className="text-center">Inicia Sesión</h1>
    {errors.map((error, i) => (
      <Message message={error} key={i} />
    ))}
    <Form className="formLogin"  onSubmit={handleSubmit(onSubmit)}>
      <Form.Group className="mb-3" controlId="email">
        <Form.Label>Email</Form.Label>
        <Form.Control type="email" placeholder="Ingrese su Email."
        {...register("email", { required: {value:true,message:"El email es obligatorio." },
        pattern: {
          value: /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/,
          message: "Correo no válido",
        },
        })}/>
        {formErrors.email&& (<span className="errorFormInvalid">{formErrors.email.message}</span>)}
      </Form.Group>
      <Form.Group className="mb-3" controlId="password">
        <Form.Label column sm="2">
          Password
        </Form.Label>
        <Col sm="12">
          <Form.Control type="password" placeholder="Password" 
          {...register("password", { required: {value:true, message:"La contraseña es requerida"}, minLength: {value:6,
          message:"la contraseña debe tener al menos 6 caracteres"} })}/>
           {formErrors.password && <span className="errorFormInvalid">{formErrors.password.message}</span>}
        </Col>
      </Form.Group>
      <div className="d-flex justify-content-end mb-2">
        <Link to="/recuperar-password" className="text-decoration-none linkText">
          ¿Olvidaste tu contraseña?
        </Link>
      </div>
      <div className="d-grid gap-2">
        <Button type="Submit">Inicia sesión</Button>
      </div>
    </Form>
    <p className="flex gap-x-2 text-center mt-2">
          No tienes un usuario? <Link to="/registrarse" className="text-decoration-none linkText">Registrate</Link>
        </p>
    </>
  )

}

export default LoginForm;