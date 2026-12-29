import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

vi.mock("../../api/auth.js", () => ({
  forgotPasswordRequest: vi.fn(),
}));

import { forgotPasswordRequest } from "../../api/auth.js";
import ForgotPasswordForm from "../../components/ForgotPasswordForm.jsx";

const GENERIC_MESSAGE =
  "Si el email está registrado, te enviamos un enlace de recuperación.";

const renderForm = () =>
  render(
    <MemoryRouter>
      <ForgotPasswordForm />
    </MemoryRouter>
  );

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("ForgotPasswordForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renderiza email accesible y enlace para volver al login", () => {
    renderForm();

    expect(
      screen.getByRole("heading", { name: /recuperar contraseña/i })
    ).toBeInTheDocument();
    const emailInput = screen.getByLabelText("Email");
    expect(emailInput).toHaveAttribute("type", "email");
    expect(emailInput).toHaveAttribute("autocomplete", "email");
    expect(
      screen.getByRole("link", { name: /volver a iniciar sesión/i })
    ).toHaveAttribute("href", "/login");
  });

  it("valida email obligatorio y formato antes de llamar a la API", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: /enviar enlace/i }));
    expect(screen.getByText("El email es obligatorio.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Email"), "no-es-email");
    await user.click(screen.getByRole("button", { name: /enviar enlace/i }));
    expect(screen.getByText("El email no es válido.")).toBeInTheDocument();
    expect(forgotPasswordRequest).not.toHaveBeenCalled();
  });

  it("muestra el mensaje genérico tras enviar y deshabilita el botón mientras carga", async () => {
    const user = userEvent.setup();
    const request = deferred();
    forgotPasswordRequest.mockReturnValue(request.promise);
    renderForm();

    await user.type(screen.getByLabelText("Email"), "usuario@example.com");
    await user.click(screen.getByRole("button", { name: /enviar enlace/i }));

    expect(forgotPasswordRequest).toHaveBeenCalledWith("usuario@example.com");
    expect(screen.getByRole("button")).toBeDisabled();

    request.resolve({ data: { message: GENERIC_MESSAGE } });

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent(GENERIC_MESSAGE);
    expect(status).toHaveAttribute("aria-live", "polite");
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /enviar enlace/i })).toBeEnabled();
    });
  });

  it("maneja 429 mostrando el mensaje del backend y reactiva el botón", async () => {
    const user = userEvent.setup();
    forgotPasswordRequest.mockRejectedValue({
      response: {
        status: 429,
        data: { message: "Demasiadas solicitudes de recuperación. Probá más tarde." },
      },
    });
    renderForm();

    await user.type(screen.getByLabelText("Email"), "usuario@example.com");
    await user.click(screen.getByRole("button", { name: /enviar enlace/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Demasiadas solicitudes de recuperación. Probá más tarde."
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /enviar enlace/i })).toBeEnabled();
    });
  });

  it("usa un mensaje de 429 por defecto si el backend no envía texto", async () => {
    const user = userEvent.setup();
    forgotPasswordRequest.mockRejectedValue({ response: { status: 429 } });
    renderForm();

    await user.type(screen.getByLabelText("Email"), "usuario@example.com");
    await user.click(screen.getByRole("button", { name: /enviar enlace/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/demasiadas solicitudes/i);
  });

  it("muestra un error genérico si falla la red", async () => {
    const user = userEvent.setup();
    forgotPasswordRequest.mockRejectedValue(new Error("Network Error"));
    renderForm();

    await user.type(screen.getByLabelText("Email"), "usuario@example.com");
    await user.click(screen.getByRole("button", { name: /enviar enlace/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no se pudo enviar la solicitud/i
    );
  });
});
