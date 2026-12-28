import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import Button from "react-bootstrap/Button";
import { useAuth } from "../context/authContext";
import { Link } from "react-router";

function NavbarComponent() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <Navbar expand="lg" className="app-navbar">
      <Container>
        <Navbar.Brand as={Link} to="/">
          <svg
            className="brand-icon"
            viewBox="0 0 16 16"
            aria-hidden="true"
            focusable="false"
          >
            <path
              fill="currentColor"
              d="M6.428 1.151C6.708.591 7.213 0 8 0s1.292.592 1.572 1.151C9.861 1.73 10 2.431 10 3v3.691l5.17 2.585a1.5 1.5 0 0 1 .83 1.342V12a.5.5 0 0 1-.582.493l-5.507-.918-.375 2.253 1.318 1.318A.5.5 0 0 1 10.5 16h-5a.5.5 0 0 1-.354-.854l1.319-1.318-.376-2.253-5.507.918A.5.5 0 0 1 0 12v-1.382a1.5 1.5 0 0 1 .83-1.342L6 6.691V3c0-.568.14-1.271.428-1.849"
            />
          </svg>
          viajapp
        </Navbar.Brand>
        {isAuthenticated && (
          <strong className="welcome-text d-none d-md-inline ms-2">
            Hola, {user.username}
          </strong>
        )}
        <Navbar.Toggle aria-controls="navbarScroll" />
        <Navbar.Collapse className="justify-content-end" id="navbarScroll">
          <Nav className="ml-auto my-2 my-lg-0 mx-2" navbarScroll>
            <Nav.Link as={Link} to="/">
              Inicio
            </Nav.Link>
            {isAuthenticated ? (
              <>
                <Nav.Link as={Link} to="/perfil">
                  Perfil
                </Nav.Link>
                <Link
                  className="btn btn-outline-success btn-sm m-1"
                  to="/crear-post"
                >
                  Crear publicación
                </Link>
                <Button
                  className="m-1"
                  variant="outline-danger"
                  size="sm"
                  onClick={() => logout()}
                >
                  Cerrar sesión
                </Button>
              </>
            ) : (
              <>
                <Nav.Link as={Link} to="/login">
                  Iniciar sesión
                </Nav.Link>
                <Nav.Link as={Link} to="/registrarse">
                  Registrarse
                </Nav.Link>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavbarComponent;
