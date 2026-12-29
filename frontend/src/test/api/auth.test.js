import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../api/axios.js", () => ({
  default: { post: vi.fn(), get: vi.fn() },
}));

import axios from "../../api/axios.js";
import {
  forgotPasswordRequest,
  resetPasswordRequest,
} from "../../api/auth.js";

describe("api/auth: recuperación de contraseña", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("forgotPasswordRequest envía POST /recuperar-password con { email }", async () => {
    axios.post.mockResolvedValue({ data: { message: "ok" } });

    const res = await forgotPasswordRequest("usuario@example.com");

    expect(axios.post).toHaveBeenCalledWith("/recuperar-password", {
      email: "usuario@example.com",
    });
    expect(res).toEqual({ data: { message: "ok" } });
  });

  it("resetPasswordRequest envía POST /restablecer-password con { token, newPassword }", async () => {
    axios.post.mockResolvedValue({ data: { message: "ok" } });

    await resetPasswordRequest({
      token: "token-de-prueba",
      newPassword: "Password-nueva-1",
    });

    expect(axios.post).toHaveBeenCalledWith("/restablecer-password", {
      token: "token-de-prueba",
      newPassword: "Password-nueva-1",
    });
  });
});
