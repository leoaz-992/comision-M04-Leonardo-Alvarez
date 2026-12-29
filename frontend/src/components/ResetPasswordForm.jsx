import { useState } from "react";
import { Form, Button } from "react-bootstrap";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { resetPasswordRequest } from "../api/auth";

const INVALID_TOKEN_MESSAGE =
  "El enlace de recuperación no es válido o venció.";
const SUCCESS_MESSAGE =
  "Contraseña actualizada correctamente. Iniciá sesión con tu nueva contraseña.";
const ERROR_FALLBACK =
  "No se pudo restablecer la contraseña. Probá de nuevo más tarde.";

const ResetPasswordForm = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token =
    searchParams.get("token") || searchParams.get("resetToken") || "";

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const [submitting, setSubmitting] = useState(false);
  const [invalidToken, setInvalidToken] = useState(false);
  const [invalidMessage, setInvalidMessage] = useState(INVALID_TOKEN_MESSAGE);
  const [errorMessage, setErrorMessage] = useState("");

  const newPasswordValue = watch("newPassword", "");

  const onSubmit = async ({ newPassword }) => {
    setSubmitting(true);
    setErrorMessage("");

    try {
      await resetPasswordRequest({ token, newPassword });
      navigate("/login", {
        replace: true,
        state: { message: SUCCESS_MESSAGE },
      });
    } catch (error) {
      const status = error?.response?.status;
      const serverMessage = error?.response?.data?.message;

      if (status === 400) {
        setInvalidToken(true);
        setInvalidMessage(
          typeof serverMessage === "string"
            ? serverMessage
            : INVALID_TOKEN_MESSAGE
        );
      } else {
        setErrorMessage(serverMessage || ERROR_FALLBACK);
      }
      setSubmitting(false);
    }
  };

  if (!token || invalidToken) {
    return (
      <>
        <h1 className="text-center">Restablecer contraseña</h1>
        <p className="alert alert-danger" role="alert">
          {invalidMessage}
        </p>
        <p className="text-center mt-2">
          <Link to="/recuperar-password" className="text-decoration-none linkText">
            Pedir otro enlace
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className="text-center">Restablecer contraseña</h1>
      <p className="text-center">Elegí una contraseña nueva para tu cuenta.</p>

      {errorMessage && (
        <p className="alert alert-danger" role="alert">
          {errorMessage}
        </p>
      )}

      <Form className="formLogin" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Form.Group className="mb-3" controlId="reset-new-password">
          <Form.Label>Nueva contraseña</Form.Label>
          <Form.Control
            type="password"
            placeholder="Mínimo 8 caracteres."
            autoComplete="new-password"
            {...register("newPassword", {
              required: {
                value: true,
                message: "La nueva contraseña es obligatoria.",
              },
              minLength: {
                value: 8,
                message:
                  "La contraseña debe tener al menos 8 caracteres.",
              },
              maxLength: {
                value: 72,
                message:
                  "La contraseña no puede tener más de 72 caracteres.",
              },
            })}
          />
          {errors.newPassword && (
            <span className="errorFormInvalid" role="alert">
              {errors.newPassword.message}
            </span>
          )}
        </Form.Group>

        <Form.Group className="mb-3" controlId="reset-confirm-password">
          <Form.Label>Confirmar contraseña</Form.Label>
          <Form.Control
            type="password"
            placeholder="Repetí la contraseña nueva."
            autoComplete="new-password"
            {...register("confirmPassword", {
              required: {
                value: true,
                message: "Confirmá tu nueva contraseña.",
              },
              validate: (value) =>
                value === newPasswordValue || "Las contraseñas no coinciden.",
            })}
          />
          {errors.confirmPassword && (
            <span className="errorFormInvalid" role="alert">
              {errors.confirmPassword.message}
            </span>
          )}
        </Form.Group>

        <div className="d-grid gap-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Actualizando..." : "Cambiar contraseña"}
          </Button>
        </div>
      </Form>

      <p className="text-center mt-2">
        <Link to="/recuperar-password" className="text-decoration-none linkText">
          Pedir otro enlace
        </Link>
      </p>
    </>
  );
};

export default ResetPasswordForm;
