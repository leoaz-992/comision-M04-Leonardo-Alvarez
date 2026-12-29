# Frontend

SPA de Viajapp construida con React, Vite y React Router.

## Puesta en marcha

1. Copiá `.env.example` a `.env` y ajustá `VITE_BACKEND_URL` si el backend no corre en `http://localhost:3000`.
2. Instalá las dependencias con `npm ci`.
3. Ejecutá `npm run dev`.

Scripts disponibles: `npm run build`, `npm run preview`, `npm run lint`, `npm test` y `npm run test:watch`.

## Tests

```sh
npm test          # corre todos los tests una vez con Vitest
npm run test:watch
```

- Runner: Vitest con entorno `jsdom` y Testing Library (`@testing-library/react`, `user-event` y `@testing-library/jest-dom`).
- Configuración: bloque `test` en `vite.config.js` y `src/test/setup.js` (limpia el DOM después de cada test).
- Los tests están en `src/test/` con extensión `.test.js` o `.test.jsx`.
- No hace falta levantar el backend: las funciones de `src/api/` se mockean con `vi.mock`.

### Cómo agregar tests

1. Creá el archivo dentro de `src/test/`, por ejemplo `src/test/components/MiComponente.test.jsx`.
2. Mockeá el módulo de API antes de importar el componente (usá la ruta relativa desde el archivo de test):

   ```jsx
   import { describe, expect, it, vi } from "vitest";
   import { render, screen } from "@testing-library/react";
   import { MemoryRouter } from "react-router";

   vi.mock("../../api/auth.js", () => ({
     forgotPasswordRequest: vi.fn(),
   }));

   import { forgotPasswordRequest } from "../../api/auth.js";
   import ForgotPasswordForm from "../../components/ForgotPasswordForm.jsx";

   it("muestra el formulario", () => {
     render(
       <MemoryRouter>
         <ForgotPasswordForm />
       </MemoryRouter>
     );
     expect(screen.getByLabelText("Email")).toBeInTheDocument();
     expect(forgotPasswordRequest).not.toHaveBeenCalled();
   });
   ```

3. Si el componente usa `useAuth`, mockeá el contexto con `vi.hoisted` + `vi.mock("../../context/authContext.jsx", ...)` (ver `src/test/components/LoginForm.test.jsx`).
4. Si el componente usa navegación o `useSearchParams`, renderizalo dentro de `MemoryRouter` con `initialEntries` y definí las rutas con `Routes`/`Route` (ver `ResetPasswordForm.test.jsx` y `ResetTokenBridge.test.jsx`).
5. Usá `userEvent.setup()` para simular interacciones y `findBy*`/`waitFor` para estados asíncronos (carga, mensajes de error, redirecciones).
6. Para correr un solo archivo o un test puntual:

   ```sh
   npx vitest run src/test/components/LoginForm.test.jsx
   npx vitest run -t "muestra el enlace"
   ```

`npm run lint` usa ESLint con `--max-warnings 0`; actualmente arrastra 7 warnings preexistentes de `react-hooks/exhaustive-deps` y `react-refresh/only-export-components` en archivos anteriores a este flujo.

La documentación completa está en el [README principal](../README.md).
