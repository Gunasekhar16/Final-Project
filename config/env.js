function clean(value) {
  if (value == null) return '';
  return String(value).trim();
}

function missingRequiredEnv(env = process.env) {
  const missing = [];
  if (!clean(env.JWT_SECRET)) missing.push('JWT_SECRET');
  if (!clean(env.MONGODB_URI)) missing.push('MONGODB_URI');
  return missing;
}

function startupError(env = process.env) {
  const missing = missingRequiredEnv(env);
  if (missing.length === 0) return null;

  const list = missing.join(', ');
  if (env.NODE_ENV === 'production') {
    return `Fatal: missing required environment variable(s) in production: ${list}. Set them in the environment before starting the server.`;
  }
  return `Missing required environment variable(s): ${list}. Copy .env.example to .env and set them before starting the server.`;
}

function assertRuntimeEnv() {
  const message = startupError();
  if (message) {
    console.error(message);
    process.exit(1);
  }
}

function getJwtSecret() {
  const secret = clean(process.env.JWT_SECRET);
  if (!secret) {
    throw new Error(startupError() || 'JWT_SECRET is not set.');
  }
  return secret;
}

function getSessionSecret() {
  return clean(process.env.SESSION_SECRET) || getJwtSecret();
}

function getMongoUri() {
  const uri = clean(process.env.MONGODB_URI);
  if (!uri) {
    throw new Error(startupError() || 'MONGODB_URI is not set.');
  }
  return uri;
}

module.exports = {
  missingRequiredEnv,
  startupError,
  assertRuntimeEnv,
  getJwtSecret,
  getSessionSecret,
  getMongoUri,
};
