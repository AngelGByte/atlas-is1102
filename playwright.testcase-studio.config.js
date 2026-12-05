require('dotenv').config();

const { defineConfig } = require('@playwright/test');

const missing = ['ADMIN_EMAIL', 'ADMIN_PASSWORD', 'EDITOR_PASSWORD']
  .filter((name) => !process.env[name]);

if (missing.length) {
  throw new Error(`Configure el entorno de TestCase Studio: ${missing.join(', ')}.`);
}

module.exports = defineConfig({
  testDir: './test/e2e',
  testMatch: '**/testcase-studio-flows.spec.js',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  outputDir: 'test-results/testcase-studio',
  use: {
    baseURL: process.env.ATLAS_E2E_BASE_URL || 'http://localhost:3333',
    browserName: 'chromium',
    channel: 'msedge',
    headless: true,
    screenshot: 'off',
    video: 'off',
    trace: 'off'
  }
});
