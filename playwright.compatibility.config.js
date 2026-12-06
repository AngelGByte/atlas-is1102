require('dotenv').config();

const { defineConfig } = require('@playwright/test');

const databaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const missing = [
  ['base PostgreSQL', databaseUrl],
  ['JWT_SECRET', process.env.JWT_SECRET],
  ['DATA_ENCRYPTION_SECRET', process.env.DATA_ENCRYPTION_SECRET],
  ['ADMIN_EMAIL', process.env.ADMIN_EMAIL],
  ['ADMIN_PASSWORD', process.env.ADMIN_PASSWORD]
].filter(([, value]) => !value).map(([name]) => name);

if (missing.length) {
  throw new Error(`Configure el entorno de compatibilidad: ${missing.join(', ')}.`);
}

const baseURL = process.env.ATLAS_COMPATIBILITY_BASE_URL || 'http://127.0.0.1:3340';

module.exports = defineConfig({
  testDir: './test/e2e',
  testMatch: '**/compatibility.spec.js',
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  reporter: 'list',
  outputDir: 'test-results/compatibility',
  use: {
    baseURL,
    viewport: { width: 1920, height: 1080 },
    headless: true,
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'edge', use: { browserName: 'chromium', channel: 'msedge' } }
  ],
  webServer: {
    command: 'node src/server.js',
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      NODE_ENV: 'test',
      PORT: process.env.ATLAS_COMPATIBILITY_PORT || '3340'
    }
  }
});
