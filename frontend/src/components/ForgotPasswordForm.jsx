import { useState } from "react";
import { Form, Button } from "react-bootstrap";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { forgotPasswordRequest } from "../api/auth";

const GENERIC_MESSAGE =
  "Si el email está registrado, te enviamos un enlace de recuperación.";
const RATE_LIMIT_FALLBACK =
  "Demasiadas solicitudes. Probá de nuevo más tarde.";
const ERROR_FALLBACK =
  "No se pudo enviar la solicitud. Probá de nuevo más tarde.";

const ForgotPasswordForm = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const onSubmit = async ({ email }) => {
    setSubmitting(true);
    setSuccessMessage("");
    setErrorMessage("");

    try {
      await forgotPasswordRequest(email);
      setSuccessMessage(GENERIC_MESSAGE);
    } catch (error) {
      const status = error?.response?.status;
      setErrorMessage(
        error?.response?.data?.message ||
          (status === 429 ? RATE_LIMIT_FALLBACK : ERROR_FALLBACK)
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1 className="text-center">Recuperar contraseña</h1>
      <p className="text-center">
        Ingresá tu email y te enviaremos un enlace para crear una contraseña
        nueva.
      </p>

      {successMessage && (
        <p className="alert alert-success" role="status" aria-live="polite">
          {successMessage}
        </p>
      )}
      {errorMessage && (
        <p className="alert alert-danger" role="alert">
          {errorMessage}
        </p>
      )}

      <Form className="formLogin" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Form.Group className="mb-3" controlId="forgot-email">
          <Form.Label>Email</Form.Label>
          <Form.Control
            type="email"
            placeholder="Ingresá tu email."
            autoComplete="email"
            {...register("email", {
              required: { value: true, message: "El email es obligatorio." },
              pattern: {
                value: /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/,
                message: "El email no es válido.",
              },
            })}
          />
          {errors.email && (
            <span className="errorFormInvalid" role="alert">
              {errors.email.message}
            </span>
          )}
        </Form.Group>

        <div className="d-grid gap-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Enviando..." : "Enviar enlace"}
          </Button>
        </div>
      </Form>

      <p className="text-center mt-2">
        <Link to="/login" className="text-decoration-none linkText">
          Volver a iniciar sesión
        </Link>
      </p>
    </>
  );
};

export default ForgotPasswordForm;
