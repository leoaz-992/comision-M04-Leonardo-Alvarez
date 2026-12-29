import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";

const { mockAuth } = vi.hoisted(() => ({
  mockAuth: {
    signin: vi.fn(),
    errors: [],
    isAuthenticated: false,
  },
}));

vi.mock("../../context/authContext.jsx", () => ({
  useAuth: () => mockAuth,
}));

import LoginForm from "../../components/LoginForm.jsx";
import Login from "../../views/login.jsx";

const renderLoginForm = () =>
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginForm />} />
        <Route path="/recuperar-password" element={<div>forgot-route</div>} />
      </Routes>
    </MemoryRouter>
  );

describe("LoginForm: recuperación de contraseña", () => {
  it("muestra el enlace ¿Olvidaste tu contraseña? debajo de la contraseña", () => {
    renderLoginForm();

    const link = screen.getByRole("link", {
      name: "¿Olvidaste tu contraseña?",
    });
    expect(link).toHaveAttribute("href", "/recuperar-password");
  });

  it("al hacer clic en el enlace navega a /recuperar-password", async () => {
    const user = userEvent.setup();
    renderLoginForm();

    await user.click(
      screen.getByRole("link", { name: "¿Olvidaste tu contraseña?" })
    );

    expect(await screen.findByText("forgot-route")).toBeInTheDocument();
  });

  it("la vista de login muestra el mensaje de éxito recibido tras el reset", () => {
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/login",
            state: {
              message:
                "Contraseña actualizada correctamente. Iniciá sesión con tu nueva contraseña.",
            },
          },
        ]}
      >
        <Routes>
          <Route path="/login" element={<Login />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Contraseña actualizada correctamente. Iniciá sesión con tu nueva contraseña."
    );
  });
});
