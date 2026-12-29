import { useLocation } from "react-router";
import LoginForm from "../components/LoginForm";

const Login = () => {
  const location = useLocation();
  const message = location.state?.message;

  return (
    <>
      <div className="row justify-content-center">
        <div className="col-12 col-sm-10 col-md-8 col-lg-6 col-xl-5 mt-4 mt-md-5">
          {message && (
            <p className="alert alert-success" role="status" aria-live="polite">
              {message}
            </p>
          )}
          <LoginForm />
        </div>
      </div>
    </>
  );
};

export default Login;
