const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { startupError } = require('../config/env');

const appPath = path.join(__dirname, '..', 'app.js');

function runApp(env) {
  return spawnSync(process.execPath, [appPath], {
    cwd: path.join(__dirname, '..'),
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      ...env,
    },
    encoding: 'utf8',
    timeout: 15000,
  });
}

describe('environment configuration', () => {
  test('names JWT_SECRET when it is missing in production', () => {
    const message = startupError({
      NODE_ENV: 'production',
      JWT_SECRET: '',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/library',
    });
    expect(message).toMatch(/production/);
    expect(message).toMatch(/JWT_SECRET/);
  });

  test('names MONGODB_URI when it is missing in production', () => {
    const message = startupError({
      NODE_ENV: 'production',
      JWT_SECRET: 'a-sufficiently-long-secret',
      MONGODB_URI: '   ',
    });
    expect(message).toMatch(/production/);
    expect(message).toMatch(/MONGODB_URI/);
  });

  test('points local runs at .env.example when secrets are missing', () => {
    const message = startupError({
      NODE_ENV: 'development',
      JWT_SECRET: '',
      MONGODB_URI: '',
    });
    expect(message).toMatch(/\.env\.example/);
    expect(message).toMatch(/JWT_SECRET/);
    expect(message).toMatch(/MONGODB_URI/);
  });

  test('accepts a complete environment', () => {
    expect(startupError({
      NODE_ENV: 'production',
      JWT_SECRET: 'a-sufficiently-long-secret',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/library',
    })).toBeNull();
  });

  test('exits on startup when JWT_SECRET is missing in production', () => {
    const result = runApp({
      NODE_ENV: 'production',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/library',
    });
    expect(result.status).toBe(1);
    expect(`${result.stdout}\n${result.stderr}`).toMatch(/JWT_SECRET/);
    expect(`${result.stdout}\n${result.stderr}`).toMatch(/production/);
  });

  test('does not keep a hard-coded signing key in the repo', () => {
    expect(fs.existsSync(path.join(__dirname, '..', 'config', 'default.json'))).toBe(false);
    const appSource = fs.readFileSync(appPath, 'utf8');
    expect(appSource).not.toMatch(/secret:\s*['"]123['"]/);
    expect(appSource).not.toMatch(/jwtPrivateKey/);
  });
});
