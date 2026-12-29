import { useSearchParams } from "react-router";
import ResetPasswordForm from "./ResetPasswordForm";

// El enlace del email apunta a la raíz (/?resetToken=...) para funcionar en
// GitHub Pages y sobrevivir a un refresh. Cuando hay resetToken se muestra el
// formulario fuera del Layout/Navbar para no cargar recursos externos mientras
// el token está en la URL.
// eslint-disable-next-line react/prop-types
const ResetTokenBridge = ({ children }) => {
  const [searchParams] = useSearchParams();

  if (searchParams.has("resetToken")) {
    return (
      <main className="container app-main">
        <div className="row justify-content-center">
          <div className="col-12 col-sm-10 col-md-8 col-lg-6 col-xl-5 mt-4 mt-md-5">
            <ResetPasswordForm />
          </div>
        </div>
      </main>
    );
  }

  return children;
};

export default ResetTokenBridge;
