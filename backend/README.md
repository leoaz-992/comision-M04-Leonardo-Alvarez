# Backend

API REST de Viajapp (Express + MongoDB/Mongoose). Incluye autenticación con JWT y cookie, protección CSRF, limitación de tasa, subida de imágenes y validación de la configuración al arrancar.

## Puesta en marcha

1. Copiá `.env.example` a `.env` y completá las variables (`MONGO_DB_URI`, `FRONTEND_URL`, `JWT_SECRET_KEY`).
2. Instalá las dependencias con `npm ci`.
3. Ejecutá `npm run dev` en desarrollo o `npm start` en producción.

La documentación completa (variables de entorno, seguridad y despliegue) está en el [README principal](../README.md).
