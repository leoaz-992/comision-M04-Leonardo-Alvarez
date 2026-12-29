import axios from "./axios.js";

export const registerRequest = async (user) => axios.post(`/registrar`, user);

export const loginRequest = async (user) => axios.post(`/login`, user);

export const verifyTokenRequest = async () => axios.post(`/verificar-token`);

export const logoutRequest = async () => axios.post(`/logout`);

export const forgotPasswordRequest = (email) =>
  axios.post("/recuperar-password", { email });

export const resetPasswordRequest = ({ token, newPassword }) =>
  axios.post("/restablecer-password", { token, newPassword });
