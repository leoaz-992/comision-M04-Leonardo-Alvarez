import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from "react-router";

vi.mock("../../api/auth.js", () => ({
  resetPasswordRequest: vi.fn(),
}));

import { resetPasswordRequest } from "../../api/auth.js";
import ResetPasswordForm from "../../components/ResetPasswordForm.jsx";

const TOKEN = "a".repeat(43);
const INVALID_MESSAGE =
  "El enlace de recuperación no es válido o venció.";
const SUCCESS_MESSAGE =
  "Contraseña actualizada correctamente. Iniciá sesión con tu nueva contraseña.";

const LocationDisplay = () => {
  const location = useLocation();
  return (
    <div>
      <span>login-route</span>
      <span data-testid="location-state-message">
        {location.state?.message}
      </span>
    </div>
  );
};

const renderForm = (initialEntry) =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<ResetPasswordForm />} />
        <Route path="/restablecer-password" element={<ResetPasswordForm />} />
        <Route path="/login" element={<LocationDisplay />} />
        <Route path="/recuperar-password" element={<div>forgot-route</div>} />
      </Routes>
    </MemoryRouter>
  );

const fillPasswords = async (user, first, second = first) => {
  await user.type(screen.getByLabelText("Nueva contraseña"), first);
  await user.type(screen.getByLabelText("Confirmar contraseña"), second);
};

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("ResetPasswordForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sin token muestra mensaje genérico y enlace para pedir otro, sin formulario", () => {
    renderForm("/restablecer-password");

    expect(
      screen.getByRole("heading", { name: /restablecer contraseña/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(INVALID_MESSAGE);
    expect(
      screen.getByRole("link", { name: /pedir otro enlace/i })
    ).toHaveAttribute("href", "/recuperar-password");
    expect(screen.queryByLabelText("Nueva contraseña")).not.toBeInTheDocument();
    expect(resetPasswordRequest).not.toHaveBeenCalled();
  });

  it("toma el token de ?token= en /restablecer-password y configura autocomplete", () => {
    renderForm(`/restablecer-password?token=${TOKEN}`);

    expect(screen.getByLabelText("Nueva contraseña")).toHaveAttribute(
      "autocomplete",
      "new-password"
    );
    expect(screen.getByLabelText("Confirmar contraseña")).toHaveAttribute(
      "autocomplete",
      "new-password"
    );
  });

  it("toma el token de ?resetToken= en la raíz", async () => {
    const user = userEvent.setup();
    resetPasswordRequest.mockResolvedValue({ data: { message: "ok" } });
    renderForm(`/?resetToken=${TOKEN}`);

    await fillPasswords(user, "Password-nueva-1");
    await user.click(
      screen.getByRole("button", { name: /cambiar contraseña/i })
    );

    await waitFor(() => {
      expect(resetPasswordRequest).toHaveBeenCalledWith({
        token: TOKEN,
        newPassword: "Password-nueva-1",
      });
    });
  });

  it("valida contraseña mínima de 8 caracteres y no llama a la API", async () => {
    const user = userEvent.setup();
    renderForm(`/restablecer-password?token=${TOKEN}`);

    await fillPasswords(user, "corta");
    await user.click(
      screen.getByRole("button", { name: /cambiar contraseña/i })
    );

    expect(
      screen.getByText("La contraseña debe tener al menos 8 caracteres.")
    ).toBeInTheDocument();
    expect(resetPasswordRequest).not.toHaveBeenCalled();
  });

  it("valida que las contraseñas coincidan y no llama a la API", async () => {
    const user = userEvent.setup();
    renderForm(`/restablecer-password?token=${TOKEN}`);

    await fillPasswords(user, "Password-nueva-1", "Password-distinta-2");
    await user.click(
      screen.getByRole("button", { name: /cambiar contraseña/i })
    );

    expect(
      screen.getByText("Las contraseñas no coinciden.")
    ).toBeInTheDocument();
    expect(resetPasswordRequest).not.toHaveBeenCalled();
  });

  it("deshabilita el botón mientras envía y al éxito redirige a /login con mensaje", async () => {
    const user = userEvent.setup();
    const request = deferred();
    resetPasswordRequest.mockReturnValue(request.promise);
    renderForm(`/restablecer-password?token=${TOKEN}`);

    await fillPasswords(user, "Password-nueva-1");
    await user.click(
      screen.getByRole("button", { name: /cambiar contraseña/i })
    );

    expect(screen.getByRole("button")).toBeDisabled();
    expect(resetPasswordRequest).toHaveBeenCalledWith({
      token: TOKEN,
      newPassword: "Password-nueva-1",
    });

    request.resolve({ data: { message: "Contraseña actualizada correctamente." } });

    expect(await screen.findByText("login-route")).toBeInTheDocument();
    expect(screen.getByTestId("location-state-message")).toHaveTextContent(
      SUCCESS_MESSAGE
    );
  });

  it("token rechazado por el backend (400): muestra mensaje y enlace para pedir otro", async () => {
    const user = userEvent.setup();
    resetPasswordRequest.mockRejectedValue({
      response: {
        status: 400,
        data: { message: INVALID_MESSAGE },
      },
    });
    renderForm(`/restablecer-password?token=${TOKEN}`);

    await fillPasswords(user, "Password-nueva-1");
    await user.click(
      screen.getByRole("button", { name: /cambiar contraseña/i })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(INVALID_MESSAGE);
    expect(
      screen.getByRole("link", { name: /pedir otro enlace/i })
    ).toHaveAttribute("href", "/recuperar-password");
    expect(screen.queryByLabelText("Nueva contraseña")).not.toBeInTheDocument();
  });

  it("maneja 429 mostrando el mensaje del backend y mantiene el formulario", async () => {
    const user = userEvent.setup();
    resetPasswordRequest.mockRejectedValue({
      response: {
        status: 429,
        data: { message: "Demasiados intentos. Probá de nuevo en unos minutos." },
      },
    });
    renderForm(`/restablecer-password?token=${TOKEN}`);

    await fillPasswords(user, "Password-nueva-1");
    await user.click(
      screen.getByRole("button", { name: /cambiar contraseña/i })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Demasiados intentos. Probá de nuevo en unos minutos."
    );
    expect(screen.getByLabelText("Nueva contraseña")).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /cambiar contraseña/i })
      ).toBeEnabled();
    });
  });

  it("muestra error genérico si falla la red", async () => {
    const user = userEvent.setup();
    resetPasswordRequest.mockRejectedValue(new Error("Network Error"));
    renderForm(`/restablecer-password?token=${TOKEN}`);

    await fillPasswords(user, "Password-nueva-1");
    await user.click(
      screen.getByRole("button", { name: /cambiar contraseña/i })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no se pudo restablecer la contraseña/i
    );
    expect(screen.getByLabelText("Nueva contraseña")).toBeInTheDocument();
  });
});
