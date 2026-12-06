const { expect, test } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const baseURL = process.env.ATLAS_COMPATIBILITY_BASE_URL || 'http://127.0.0.1:3340';
const evidenceDirectory = path.resolve(__dirname, '../../docs/evidencias/08_compatibilidad');
const viewports = [
  { width: 1920, height: 1080 },
  { width: 1366, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 }
];
const runId = (process.env.ATLAS_COMPATIBILITY_RUN_ID || new Date().toISOString())
  .replace(/[^0-9A-Za-z_-]/g, '-');
const resultsFile = path.join(evidenceDirectory, `08_compatibilidad_resultados_${runId}.csv`);
const pdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<<>>\n%%EOF\n');

function csv(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function screenshotPath(browserName, flow, viewport) {
  return path.join(
    evidenceDirectory,
    `08_compatibilidad_${browserName}_${flow}_${viewport.width}x${viewport.height}_${runId}.png`
  );
}

async function requestApi(token, method, route) {
  const response = await fetch(`${baseURL}${route}`, {
    method,
    headers: { Authorization: `Bearer ${token}` }
  });
  return { status: response.status, body: await response.text() };
}

async function removeRecord(token, route) {
  const response = await requestApi(token, 'DELETE', route);
  expect(response.status).toBe(204);
}

async function openView(page, view, title) {
  const menu = page.getByRole('button', { name: 'Abrir menú' });
  if (await menu.isVisible()) await menu.click();
  await page.locator(`.nav-item[data-view="${view}"]`).click();
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
  const tableTitles = {
    clients: 'Cliente registrados',
    contracts: 'Contrato',
    documents: 'Documento',
    audit: 'Fecha y hora'
  };
  await expect(page.locator('#view-content .table-toolbar h2')).toHaveText(tableTitles[view]);
}

async function capture(page, browserName, flow, viewport) {
  await page.screenshot({ path: screenshotPath(browserName, flow, viewport) });
}

test.beforeAll(() => {
  fs.mkdirSync(evidenceDirectory, { recursive: true });
  try {
    fs.writeFileSync(
      resultsFile,
      'browser,viewport_width,viewport_height,login,client,pdf_upload,audit,recorded_at\n',
      { flag: 'wx' }
    );
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
});

test('Flujos principales en los cuatro viewports', async ({ browser }, testInfo) => {
  const browserName = testInfo.project.name;
  const context = await browser.newContext({ viewport: viewports[0] });
  const page = await context.newPage();
  let token = '';

  try {
    page.setDefaultTimeout(10_000);
    const pageResponse = await page.goto(`${baseURL}/`);
    const contentSecurityPolicy = pageResponse.headers()['content-security-policy'];
    expect(contentSecurityPolicy).toContain("default-src 'self'");
    expect(contentSecurityPolicy).not.toContain('upgrade-insecure-requests');
    const loginResponsePromise = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/api/auth/login'
    , { timeout: 10_000 });
    await page.locator('#login-email').fill(process.env.ADMIN_EMAIL);
    await page.locator('#login-password').fill(process.env.ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    const loginResponse = await loginResponsePromise;
    expect(loginResponse.status()).toBe(200);
    token = (await loginResponse.json()).token;
    await expect(page.locator('#login-password')).toHaveValue('');
    await expect(page.getByRole('heading', { name: 'Resumen', level: 1 })).toBeVisible();
    await expect(page.locator('#profile-role')).toHaveText('admin');
    await capture(page, browserName, 'login', viewports[0]);

    for (const viewport of viewports) {
      await test.step(`${browserName} ${viewport.width}x${viewport.height}`, async () => {
        const status = {
          login: viewport === viewports[0] ? 'PASS' : 'PASS_SESSION_REUSED',
          client: 'NOT_RUN',
          pdfUpload: 'NOT_RUN',
          audit: 'NOT_RUN'
        };
        let clientId;
        let contractId;
        let documentId;
        const email = `eft-${browserName}-${viewport.width}-${Date.now()}@example.cl`;
        const contractNumber = `EFT-${browserName}-${viewport.width}-${Date.now()}`;
        const clientName = `Cliente EFT ${browserName} ${viewport.width}`;
        const documentName = `PDF EFT ${browserName} ${viewport.width}`;

        await page.setViewportSize(viewport);
        try {
          await openView(page, 'clients', 'Clientes');
          await page.getByRole('button', { name: /Nuevo/ }).click();
          await page.getByRole('dialog', { name: 'Nuevo cliente' }).waitFor();
          await page.locator('#field-name').fill(clientName);
          await page.locator('#field-company').fill(`Empresa EFT ${browserName}`);
          await page.locator('#field-rut').fill('76.123.456-7');
          await page.locator('#field-email').fill(email);
          await page.locator('#field-phone').fill('+56911112222');
          await page.locator('#field-address').fill('Av. Sintética 123, Santiago');
          await page.locator('#field-riskLevel').selectOption('medio');
          await page.locator('#field-status').selectOption('activo');
          await page.locator('#field-bankAccount').fill('001234567890');
          await page.locator('#field-bankAccount').evaluate((input) => { input.type = 'password'; });
          const clientResponsePromise = page.waitForResponse((response) =>
            new URL(response.url()).pathname === '/api/clients' &&
            response.request().method() === 'POST'
          );
          await page.getByRole('button', { name: 'Crear registro' }).click();
          const clientResponse = await clientResponsePromise;
          expect(clientResponse.status()).toBe(201);
          clientId = (await clientResponse.json()).id;
          const clientRow = page.getByRole('row').filter({ hasText: email });
          await expect(clientRow).toBeVisible();
          await expect(clientRow).toContainText('•••• 7890');
          await expect(clientRow).not.toContainText('001234567890');
          status.client = 'PASS';
          await capture(page, browserName, 'cliente', viewport);

          await openView(page, 'contracts', 'Contratos');
          await page.getByRole('button', { name: /Nuevo/ }).click();
          await page.getByRole('dialog', { name: 'Nuevo contrato' }).waitFor();
          await page.locator('#field-clientId').selectOption(String(clientId));
          await page.locator('#field-number').fill(contractNumber);
          await page.locator('#field-title').fill(`Contrato EFT ${browserName}`);
          await page.locator('#field-value').fill('1000000');
          await page.locator('#field-status').selectOption('activo');
          const startDate = new Date().toISOString().slice(0, 10);
          const endDate = new Date();
          endDate.setFullYear(endDate.getFullYear() + 1);
          await page.locator('#field-startDate').fill(startDate);
          await page.locator('#field-endDate').fill(endDate.toISOString().slice(0, 10));
          await page.locator('#field-manager').fill('Responsable EFT');
          const contractResponsePromise = page.waitForResponse((response) =>
            new URL(response.url()).pathname === '/api/contracts' &&
            response.request().method() === 'POST'
          );
          await page.getByRole('button', { name: 'Crear registro' }).click();
          const contractResponse = await contractResponsePromise;
          expect(contractResponse.status()).toBe(201);
          contractId = (await contractResponse.json()).id;
          await expect(page.getByRole('row').filter({ hasText: contractNumber })).toBeVisible();

          await openView(page, 'documents', 'Documentos');
          await page.getByRole('button', { name: /Nuevo/ }).click();
          await page.getByRole('dialog', { name: 'Nuevo documento' }).waitFor();
          await page.locator('#field-contractId').selectOption(String(contractId));
          await page.locator('#field-name').fill(documentName);
          await page.locator('#field-category').fill('Contrato');
          await page.locator('#field-file').setInputFiles({
            name: 'eft-contrato-sintetico.pdf',
            mimeType: 'application/pdf',
            buffer: pdfBuffer
          });
          const uploadResponsePromise = page.waitForResponse((response) =>
            new URL(response.url()).pathname === `/api/contracts/${contractId}/documents/upload`
          );
          await page.getByRole('button', { name: 'Crear registro' }).click();
          const uploadResponse = await uploadResponsePromise;
          expect(uploadResponse.status()).toBe(201);
          documentId = (await uploadResponse.json()).id;
          await expect(page.getByRole('row').filter({ hasText: documentName })).toBeVisible();
          status.pdfUpload = 'PASS';
          await capture(page, browserName, 'pdf', viewport);

          const auditResponse = await requestApi(token, 'GET', '/api/audit');
          expect(auditResponse.status).toBe(200);
          const auditEvents = JSON.parse(auditResponse.body);
          expect(auditEvents.some((event) =>
            event.actor_email === process.env.ADMIN_EMAIL &&
            event.entity === 'clients' &&
            String(event.entity_id) === String(clientId)
          )).toBe(true);
          expect(auditEvents.some((event) =>
            event.actor_email === process.env.ADMIN_EMAIL &&
            event.entity === 'documents' &&
            String(event.entity_id) === String(documentId)
          )).toBe(true);
          await openView(page, 'audit', 'Auditoría');
          await expect(page.getByRole('row').filter({ hasText: process.env.ADMIN_EMAIL }).first())
            .toBeVisible();
          status.audit = 'PASS';
          await capture(page, browserName, 'auditoria', viewport);
        } finally {
          try {
            if (documentId) await removeRecord(token, `/api/documents/${documentId}`);
            if (contractId) await removeRecord(token, `/api/contracts/${contractId}`);
            if (clientId) await removeRecord(token, `/api/clients/${clientId}`);
          } finally {
            const loginResult = viewport === viewports[0]
              ? status.login
              : 'PASS_SESSION_REUSED';
            const values = [
              browserName,
              viewport.width,
              viewport.height,
              loginResult,
              status.client,
              status.pdfUpload,
              status.audit,
              new Date().toISOString()
            ];
            fs.appendFileSync(resultsFile, `${values.map(csv).join(',')}\n`);
          }
        }
      });
    }
  } finally {
    await context.close();
  }
});
