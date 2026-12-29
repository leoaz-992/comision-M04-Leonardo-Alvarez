import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("../api/auth.js", () => ({
  registerRequest: vi.fn(),
  loginRequest: vi.fn(),
  verifyTokenRequest: vi.fn(),
  logoutRequest: vi.fn(),
  forgotPasswordRequest: vi.fn(),
  resetPasswordRequest: vi.fn(),
}));

import { verifyTokenRequest } from "../api/auth.js";
import App from "../App.jsx";

const TOKEN = "c".repeat(43);

describe("App: rutas de recuperación de contraseña", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifyTokenRequest.mockResolvedValue({ data: false });
  });

  it("con ?resetToken= en la raíz muestra el reset fuera del Layout/Navbar", async () => {
    window.history.pushState({}, "", `/?resetToken=${TOKEN}`);
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: /restablecer contraseña/i })
    ).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByText("viajapp")).not.toBeInTheDocument();
  });

  it("la ruta pública /recuperar-password muestra el formulario dentro del Layout", async () => {
    window.history.pushState({}, "", "/recuperar-password");
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: /recuperar contraseña/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });

  it("en /login muestra el enlace ¿Olvidaste tu contraseña?", async () => {
    window.history.pushState({}, "", "/login");
    render(<App />);

    expect(
      await screen.findByRole("link", { name: "¿Olvidaste tu contraseña?" })
    ).toHaveAttribute("href", "/recuperar-password");
  });
});
