import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";

vi.mock("../../api/auth.js", () => ({
  resetPasswordRequest: vi.fn(),
}));

import { resetPasswordRequest } from "../../api/auth.js";
import ResetTokenBridge from "../../components/ResetTokenBridge.jsx";

const TOKEN = "b".repeat(43);

describe("ResetTokenBridge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("con ?resetToken= en la raíz muestra el formulario y oculta el resto de la app", () => {
    render(
      <MemoryRouter initialEntries={[`/?resetToken=${TOKEN}`]}>
        <ResetTokenBridge>
          <div data-testid="app-shell">contenido normal</div>
        </ResetTokenBridge>
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: /restablecer contraseña/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nueva contraseña")).toBeInTheDocument();
    expect(screen.queryByTestId("app-shell")).not.toBeInTheDocument();
  });

  it("sin resetToken renderiza el contenido normal de la app", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <ResetTokenBridge>
          <div data-testid="app-shell">contenido normal</div>
        </ResetTokenBridge>
      </MemoryRouter>
    );

    expect(screen.getByTestId("app-shell")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /restablecer contraseña/i })
    ).not.toBeInTheDocument();
  });

  it("envía el resetToken de la URL y navega a /login al completar", async () => {
    const user = userEvent.setup();
    resetPasswordRequest.mockResolvedValue({ data: { message: "ok" } });

    render(
      <MemoryRouter initialEntries={[`/?resetToken=${TOKEN}`]}>
        <Routes>
          <Route
            path="/"
            element={
              <ResetTokenBridge>
                <div data-testid="app-shell">contenido normal</div>
              </ResetTokenBridge>
            }
          />
          <Route path="/login" element={<div>login-route</div>} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Nueva contraseña"), "Password-nueva-1");
    await user.type(
      screen.getByLabelText("Confirmar contraseña"),
      "Password-nueva-1"
    );
    await user.click(
      screen.getByRole("button", { name: /cambiar contraseña/i })
    );

    await waitFor(() => {
      expect(resetPasswordRequest).toHaveBeenCalledWith({
        token: TOKEN,
        newPassword: "Password-nueva-1",
      });
    });
    expect(await screen.findByText("login-route")).toBeInTheDocument();
  });
});
