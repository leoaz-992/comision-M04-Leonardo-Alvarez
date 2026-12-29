// Validación de configuración sensible al arrancar.
// En producción un secreto débil, una URL de frontend ausente o una conexión
// insegura deben detener el servidor: de lo contrario se podrían falsificar
// tokens, dejar CORS abierto o desplegar sin HTTPS.

const isProduction = process.env.NODE_ENV === "production";

// Valores de ejemplo que nunca deben usarse en un despliegue real.
const WEAK_JWT_SECRETS = new Set([
  "claveSecreta",
  "secret",
  "secretkey",
  "changeme",
  "jwt_secret",
]);

// Hosts que solo tienen sentido en desarrollo local.
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const isLocalHostname = (hostname) =>
  LOCAL_HOSTNAMES.has(hostname) || hostname.endsWith(".localhost");

const parseUrl = (value) => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

const validateEnvironment = () => {
  const problems = [];

  // Secreto del JWT: debe existir, no ser un ejemplo y tener longitud mínima.
  const jwtSecret = process.env.JWT_SECRET_KEY;
  if (!jwtSecret) {
    problems.push("JWT_SECRET_KEY no está definida.");
  } else if (WEAK_JWT_SECRETS.has(jwtSecret)) {
    problems.push("JWT_SECRET_KEY usa un valor de ejemplo inseguro.");
  } else if (jwtSecret.length < 32) {
    problems.push("JWT_SECRET_KEY debe tener al menos 32 caracteres.");
  }

  // URL pública del frontend: se usa para CORS y para validar Origin/Referer.
  const frontendUrl = process.env.FRONTEND_URL;
  if (!frontendUrl) {
    problems.push("FRONTEND_URL no está definida.");
  } else {
    const parsed = parseUrl(frontendUrl);
    if (!parsed) {
      problems.push("FRONTEND_URL no es una URL válida.");
    } else {
      if (!["http:", "https:"].includes(parsed.protocol)) {
        problems.push("FRONTEND_URL debe usar http o https.");
      }

      if (isProduction) {
        if (parsed.protocol !== "https:") {
          problems.push("FRONTEND_URL debe usar https en producción.");
        }
        if (isLocalHostname(parsed.hostname)) {
          problems.push(
            "FRONTEND_URL no puede apuntar a localhost en producción."
          );
        }
      }
    }
  }

  // Conexión a MongoDB.
  const mongoUri = process.env.MONGO_DB_URI;
  if (!mongoUri) {
    problems.push("MONGO_DB_URI no está definida.");
  } else if (!/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
    problems.push(
      "MONGO_DB_URI debe empezar con mongodb:// o mongodb+srv://."
    );
  }

  // Puerto del servidor.
  if (process.env.PORT) {
    const port = Number(process.env.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      problems.push("PORT debe ser un número entero entre 1 y 65535.");
    }
  }

  // SMTP para el email de recuperación de contraseña. En producción es
  // obligatorio para no arrancar sin forma de entregar los enlaces.
  if (isProduction) {
    for (const variable of [
      "SMTP_HOST",
      "SMTP_PORT",
      "SMTP_USER",
      "SMTP_PASS",
      "MAIL_FROM",
    ]) {
      if (!process.env[variable]) {
        problems.push(`${variable} no está definida.`);
      }
    }

    if (process.env.SMTP_PORT) {
      const smtpPort = Number(process.env.SMTP_PORT);
      if (
        !Number.isInteger(smtpPort) ||
        smtpPort < 1 ||
        smtpPort > 65535
      ) {
        problems.push("SMTP_PORT debe ser un número entero entre 1 y 65535.");
      }
    }

    if (
      process.env.SMTP_SECURE &&
      !["true", "false"].includes(process.env.SMTP_SECURE)
    ) {
      problems.push('SMTP_SECURE debe ser "true" o "false".');
    }
  }

  // Cantidad de saltos de proxy a confiar (0 = sin proxy).
  if (process.env.TRUST_PROXY) {
    const hops = Number(process.env.TRUST_PROXY);
    if (!Number.isInteger(hops) || hops < 0) {
      problems.push(
        "TRUST_PROXY debe ser un número entero mayor o igual a 0."
      );
    }
  }

  if (problems.length === 0) return;

  const detalle = problems.map((problem) => `- ${problem}`).join("\n");

  if (isProduction) {
    throw new Error(`Configuración insegura o incompleta:\n${detalle}`);
  }

  console.warn(`[config] Revisá estas variables de entorno:\n${detalle}`);
};

module.exports = { validateEnvironment, isProduction };
