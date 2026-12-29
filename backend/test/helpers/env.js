// Entorno común de tests. Debe requerirse ANTES que la app para que los
// módulos que leen process.env al cargarse (jwt, origins, session) tomen
// estos valores.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET_KEY = "test-secret-key-con-al-menos-32-caracteres-123456";
process.env.FRONTEND_URL =
  "https://leoaz-992.github.io/comision-M04-Leonardo-Alvarez";
process.env.MONGO_DB_URI = "mongodb://127.0.0.1:27017/viajapp-test";
// En tests usamos X-Forwarded-For para aislar los límites por IP.
process.env.TRUST_PROXY = "1";

// Sin SMTP en tests: el mailer usa el fallback de desarrollo o un mock.
delete process.env.SMTP_HOST;
delete process.env.SMTP_PORT;
delete process.env.SMTP_SECURE;
delete process.env.SMTP_USER;
delete process.env.SMTP_PASS;
delete process.env.MAIL_FROM;
delete process.env.PASSWORD_RESET_TTL_MINUTES;
