// Validación de configuración sensible al arrancar.
// En producción un secreto débil o una URL de frontend ausente deben detener el
// servidor: de lo contrario se podrían falsificar tokens o dejar CORS abierto.

const isProduction = process.env.NODE_ENV === "production";

// Valores de ejemplo que nunca deben usarse en un despliegue real.
const WEAK_JWT_SECRETS = new Set([
  "claveSecreta",
  "secret",
  "secretkey",
  "changeme",
  "jwt_secret",
]);

const validateEnvironment = () => {
  const problems = [];

  const jwtSecret = process.env.JWT_SECRET_KEY;
  if (!jwtSecret) {
    problems.push("JWT_SECRET_KEY no está definida.");
  } else if (WEAK_JWT_SECRETS.has(jwtSecret)) {
    problems.push("JWT_SECRET_KEY usa un valor de ejemplo inseguro.");
  } else if (jwtSecret.length < 32) {
    problems.push("JWT_SECRET_KEY debe tener al menos 32 caracteres.");
  }

  if (!process.env.FRONTEND_URL) {
    problems.push("FRONTEND_URL no está definida.");
  }

  if (!process.env.MONGO_DB_URI) {
    problems.push("MONGO_DB_URI no está definida.");
  }

  if (problems.length === 0) return;

  const detalle = problems.map((problem) => `- ${problem}`).join("\n");

  if (isProduction) {
    throw new Error(`Configuración insegura o incompleta:\n${detalle}`);
  }

  console.warn(`[config] Revisá estas variables de entorno:\n${detalle}`);
};

module.exports = { validateEnvironment, isProduction };
