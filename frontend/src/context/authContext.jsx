import { useEffect } from "react";
import { createContext, useContext, useState } from "react";
import {
  loginRequest,
  registerRequest,
  verifyTokenRequest,
  logoutRequest,
} from "../api/auth";
import { setCsrfToken } from "../api/axios";

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error("useAuth debe usarse dentro de un AuthProvider");
  return context;
};

// eslint-disable-next-line react/prop-types
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);

  // borra los errores despues de 5 segundos
  useEffect(() => {
    if (errors.length > 0) {
      const timer = setTimeout(() => {
        setErrors([]);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [errors]);

  //registro
  const signup = async (user) => {
    setErrors([]);
    try {
      const res = await registerRequest(user);
      if (res.status === 200) {
        setCsrfToken(res.data.csrfToken);
        setUser(res.data);
        setIsAuthenticated(true);
        return res.data;
      }
    } catch (error) {
      setErrors([
        error?.response?.data?.message ||
          "No se pudo completar el registro.",
      ]);
    }
  };
  //inicia sesion
  const signin = async (user) => {
    setErrors([]);
    try {
      const res = await loginRequest(user);
      setCsrfToken(res.data.csrfToken);
      setIsAuthenticated(true);
      setUser(res.data);
      return res.data;
    } catch (error) {
      setErrors([
        error?.response?.data?.message || "No se pudo iniciar sesión.",
      ]);
    }
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } catch {
      // Si el backend no responde, igual limpiamos el estado local.
    }
    setCsrfToken(null);
    setUser(null);
    setIsAuthenticated(false);
  };

  useEffect(() => {
    const checkLogin = async () => {
      // La cookie de sesión es HttpOnly: el navegador la envía sola, no se
      // puede (ni se debe) leer desde JS.
      try {
        const res = await verifyTokenRequest();
        if (!res.data) {
          setIsAuthenticated(false);
          return;
        }
        setCsrfToken(res.data.csrfToken);
        setIsAuthenticated(true);
        setUser(res.data);
      } catch {
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    checkLogin();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        signup,
        signin,
        logout,
        isAuthenticated,
        errors,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
