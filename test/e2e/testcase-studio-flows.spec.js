const { expect, test } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const baseURL = process.env.ATLAS_E2E_BASE_URL || 'http://localhost:3333';
const evidenceDirectory = path.resolve(__dirname, '../../docs/evidencias/testcase-studio');
const recordingDirectory = path.resolve(__dirname, '../../test-results/testcase-studio/videos');

function evidencePath(name) {
  return path.join(evidenceDirectory, name);
}

async function screenshot(page, name) {
  await page.screenshot({ path: evidencePath(name), fullPage: false });
}

async function recordedFlow(browser, testCase, run) {
  fs.mkdirSync(evidenceDirectory, { recursive: true });
  fs.mkdirSync(recordingDirectory, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    recordVideo: {
      dir: recordingDirectory,
      size: { width: 1280, height: 800 }
    }
  });
  const page = await context.newPage();

  try {
    await run(page);
  } finally {
    await context.close();
    const video = page.video();
    if (video) await video.saveAs(evidencePath(`${testCase}.webm`));
  }
}

async function signIn(page, email, password) {
  await page.goto(`${baseURL}/`);
  const responsePromise = page.waitForResponse((response) =>
    response.url().endsWith('/api/auth/login')
  );
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const result = await response.json();
  await expect(page.locator('#profile-role')).toHaveText(result.user.role);
  await expect(page.locator('#view-title')).toHaveText('Resumen');
  return result.token;
}

async function apiRequest(page, token, method, route, body) {
  const options = {
    method,
    headers: { Authorization: `Bearer ${token}` }
  };
  if (body !== undefined) options.data = body;
  const response = await page.context().request.fetch(new URL(route, baseURL).toString(), options);
  return {
    status: response.status(),
    headers: response.headers(),
    body: await response.text()
  };
}

async function openClients(page) {
  await page.locator('.nav-item[data-view="clients"]').click();
  await expect(page.getByRole('heading', { name: 'Clientes', level: 1 })).toBeVisible();
}

test('TC-01 Login inválido y luego válido (CP-AUT-01/02)', async ({ browser }) => {
  await recordedFlow(browser, 'TC-01', async (page) => {
    await page.goto(`${baseURL}/`);
    await page.locator('#login-email').fill(process.env.ADMIN_EMAIL);
    await page.locator('#login-password').fill('ClaveIncorrecta-TC01-2026!');
    const invalidResponsePromise = page.waitForResponse((response) =>
      response.url().endsWith('/api/auth/login')
    );
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    const invalidResponse = await invalidResponsePromise;
    expect(invalidResponse.status()).toBe(401);
    await expect(page.locator('#login-error')).toContainText('Credenciales inválidas');
    await expect(page.locator('#app-shell')).toHaveClass(/hidden/);
    await screenshot(page, 'TC-01_pasos.png');

    const validResponsePromise = page.waitForResponse((response) =>
      response.url().endsWith('/api/auth/login')
    );
    await page.locator('#login-password').fill(process.env.ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    const validResponse = await validResponsePromise;
    expect(validResponse.status()).toBe(200);
    const result = await validResponse.json();
    expect(result.user.role).toBe('admin');
    await expect(page.locator('#profile-role')).toHaveText('admin');
    await screenshot(page, 'TC-01_resultado.png');
  });
});

test('TC-02 Crear cliente y mostrar solo los últimos cuatro dígitos (CP-CLI-01/02)', async ({ browser }) => {
  await recordedFlow(browser, 'TC-02', async (page) => {
    await signIn(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    const email = `tc02-${Date.now()}@example.cl`;
    await openClients(page);
    await page.getByRole('button', { name: /Nuevo/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo cliente' });
    await expect(dialog).toBeVisible();
    await page.locator('#field-name').fill('Cliente Prueba TC02');
    await page.locator('#field-company').fill('Empresa Demo');
    await page.locator('#field-rut').fill('76.123.456-7');
    await page.locator('#field-email').fill(email);
    await page.locator('#field-phone').fill('+56911112222');
    await page.locator('#field-address').fill('Av. Sintética 123, Santiago');
    await page.locator('#field-riskLevel').selectOption('medio');
    await page.locator('#field-status').selectOption('activo');
    await page.locator('#field-bankAccount').fill('001234567890');
    await page.locator('#field-bankAccount').evaluate((input) => { input.type = 'password'; });
    await screenshot(page, 'TC-02_pasos.png');
    const createResponsePromise = page.waitForResponse((response) =>
      response.url().endsWith('/api/clients') && response.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Crear registro' }).click();
    const createResponse = await createResponsePromise;
    expect(createResponse.status()).toBe(201);
    await expect(dialog).not.toBeVisible();
    const row = page.getByRole('row').filter({ hasText: email });
    await expect(row).toBeVisible();
    await expect(row).toContainText('•••• 7890');
    await expect(row).not.toContainText('001234567890');
    await screenshot(page, 'TC-02_resultado.png');
  });
});

test('TC-03 Rechazar correo inválido sin crear cliente (CP-CLI-03)', async ({ browser }) => {
  await recordedFlow(browser, 'TC-03', async (page) => {
    const token = await signIn(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    const before = await apiRequest(page, token, 'GET', '/api/clients?limit=200&page=1');
    expect(before.status).toBe(200);
    const beforeCount = Number(before.headers['x-total-count']);
    await openClients(page);
    await page.getByRole('button', { name: /Nuevo/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo cliente' });
    await page.locator('#field-name').fill('Cliente correo inválido TC03');
    await page.locator('#field-company').fill('Empresa inválida TC03');
    await page.locator('#field-rut').fill('76.123.456-7');
    await page.locator('#field-address').fill('Av. Sintética 123, Santiago');
    await page.locator('#field-email').fill('correo-invalido');
    await page.locator('#field-phone').fill('+56911112222');
    await page.locator('#field-riskLevel').selectOption('medio');
    await page.locator('#field-status').selectOption('activo');
    await page.locator('#field-bankAccount').fill('001234567890');
    const email = page.locator('#field-email');
    expect(await email.evaluate((input) => input.validity.typeMismatch)).toBe(true);
    const validationMessage = await email.evaluate((input) => input.validationMessage);
    expect(validationMessage).not.toBe('');
    console.log(`TC-03 validation message: ${validationMessage}`);
    await screenshot(page, 'TC-03_pasos.png');
    await page.getByRole('button', { name: 'Crear registro' }).click();
    await expect(dialog).toBeVisible();
    await expect(email).toHaveValue('correo-invalido');
    expect(await email.evaluate((input) => input.validity.typeMismatch)).toBe(true);
    await expect(page.locator('#field-email-error')).toHaveText(validationMessage);
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await email.evaluate((input) => input.reportValidity());
    await screenshot(page, 'TC-03_resultado.png');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).not.toBeVisible();
    const after = await apiRequest(page, token, 'GET', '/api/clients?limit=200&page=1');
    expect(after.status).toBe(200);
    expect(Number(after.headers['x-total-count'])).toBe(beforeCount);
    await expect(page.getByRole('row').filter({ hasText: 'Empresa inválida TC03' })).toHaveCount(0);
  });
});

test('TC-04 El editor puede leer, pero no crear ni eliminar clientes (CP-ROL-01)', async ({ browser, request }) => {
  const adminLogin = await request.post(new URL('/api/auth/login', baseURL).toString(), {
    data: {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD
    }
  });
  expect(adminLogin.status()).toBe(200);
  const adminToken = (await adminLogin.json()).token;
  const existingUsers = await request.get(new URL('/api/users', baseURL).toString(), {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  expect(existingUsers.status()).toBe(200);
  const editorExists = (await existingUsers.json())
    .some((user) => user.email === 'editor@atlas.cl');
  test.skip(
    !editorExists && process.env.ATLAS_E2E_CREATE_EDITOR !== 'true',
    'Requiere autorización para crear editor@atlas.cl; habilite ATLAS_E2E_CREATE_EDITOR=true después de aprobarlo.'
  );

  await recordedFlow(browser, 'TC-04', async (page) => {
    await signIn(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    const usersResponse = await apiRequest(page, adminToken, 'GET', '/api/users');
    expect(usersResponse.status).toBe(200);
    const users = JSON.parse(usersResponse.body);
    const editorExistsNow = users.some((user) => user.email === 'editor@atlas.cl');
    if (!editorExistsNow) {
      await page.locator('.nav-item[data-view="users"]').click();
      await expect(page.getByRole('heading', { name: 'Usuarios', level: 1 })).toBeVisible();
      await page.getByRole('button', { name: /Nuevo/ }).click();
      await expect(page.getByRole('dialog', { name: 'Nuevo usuario' })).toBeVisible();
      await page.locator('#field-name').fill('Editor Prueba TC');
      await page.locator('#field-email').fill('editor@atlas.cl');
      await page.locator('#field-password').fill(process.env.EDITOR_PASSWORD);
      await page.locator('#field-role').selectOption('editor');
      await page.locator('#field-active').selectOption('true');
      await screenshot(page, 'TC-04_pasos.png');
      await page.getByRole('button', { name: 'Crear registro' }).click();
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await expect(page.getByRole('row').filter({ hasText: 'editor@atlas.cl' })).toBeVisible();
    } else {
      await page.locator('.nav-item[data-view="users"]').click();
      await expect(page.getByRole('heading', { name: 'Usuarios', level: 1 })).toBeVisible();
      await screenshot(page, 'TC-04_pasos.png');
    }

    await page.locator('#logout-button').click();
    await expect(page.locator('#login-screen')).toBeVisible();
    const editorToken = await signIn(page, 'editor@atlas.cl', process.env.EDITOR_PASSWORD);
    expect(editorToken).toBeTruthy();
    await openClients(page);
    await expect(page.getByRole('row').filter({ hasText: 'Empresa Demo' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Nuevo/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Eliminar' })).toHaveCount(0);

    const clientList = await apiRequest(page, editorToken, 'GET', '/api/clients?limit=1&page=1');
    expect(clientList.status).toBe(200);
    const clientId = JSON.parse(clientList.body)[0].id;
    expect(clientId).toBeTruthy();
    const createAttempt = await apiRequest(page, editorToken, 'POST', '/api/clients', {
      name: 'Intento editor TC04',
      company: 'Empresa bloqueada TC04',
      email: 'tc04-editor@example.cl'
    });
    expect(createAttempt.status).toBe(403);
    const deleteAttempt = await apiRequest(page, editorToken, 'DELETE', '/api/clients/999999999999999999');
    expect(deleteAttempt.status).toBe(403);
    console.log(`TC-04 denied writes: create=${createAttempt.status}, delete=${deleteAttempt.status}`);
    await screenshot(page, 'TC-04_resultado.png');
  });
});

test('TC-05 Crear contrato de prueba (CP-CTO-01)', async ({ browser }) => {
  await recordedFlow(browser, 'TC-05', async (page) => {
    await signIn(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    await page.locator('.nav-item[data-view="contracts"]').click();
    await expect(page.getByRole('heading', { name: 'Contratos', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: /Nuevo/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo contrato' });
    await expect(dialog).toBeVisible();
    const clientOption = page.locator('#field-clientId option').filter({ hasText: 'Empresa Demo' }).first();
    const clientId = await clientOption.getAttribute('value');
    expect(clientId).toBeTruthy();
    await page.locator('#field-clientId').selectOption(clientId);
    const contractNumber = `TC05-${Date.now()}`;
    await page.locator('#field-number').fill(contractNumber);
    await page.locator('#field-title').fill('Contrato de prueba TC05');
    await page.locator('#field-value').fill('1000000');
    await page.locator('#field-status').selectOption('activo');
    const startDate = new Date().toISOString().slice(0, 10);
    const end = new Date();
    end.setFullYear(end.getFullYear() + 1);
    await page.locator('#field-startDate').fill(startDate);
    await page.locator('#field-endDate').fill(end.toISOString().slice(0, 10));
    await page.locator('#field-manager').fill('Responsable TC05');
    await screenshot(page, 'TC-05_pasos.png');
    await page.getByRole('button', { name: 'Crear registro' }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: contractNumber })).toBeVisible();
    await screenshot(page, 'TC-05_resultado.png');
  });
});

test('TC-06 La auditoría muestra actor, fecha y eventos anteriores (CP-AUD-01)', async ({ browser }) => {
  await recordedFlow(browser, 'TC-06', async (page) => {
    const token = await signIn(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    const auditResponse = await apiRequest(page, token, 'GET', '/api/audit');
    expect(auditResponse.status).toBe(200);
    const events = JSON.parse(auditResponse.body);
    expect(events.some((event) =>
      event.actor_email === process.env.ADMIN_EMAIL && event.action === 'create' && event.entity === 'clients'
    )).toBe(true);
    expect(events.some((event) =>
      event.actor_email === process.env.ADMIN_EMAIL && event.action === 'create' && event.entity === 'contracts'
    )).toBe(true);
    expect(events.every((event) => Number.isFinite(Date.parse(event.created_at)))).toBe(true);
    await page.locator('.nav-item[data-view="audit"]').click();
    await expect(page.getByRole('heading', { name: 'Auditoría', level: 1 })).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: process.env.ADMIN_EMAIL }).first()).toBeVisible();
    await screenshot(page, 'TC-06_pasos.png');
    await screenshot(page, 'TC-06_resultado.png');
  });
});

test('EFT-04 La búsqueda filtra como texto y no ejecuta consultas SQL', async ({ page }) => {
  const token = await signIn(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  const email = `eft04-${Date.now()}@example.test`;
  const created = await apiRequest(page, token, 'POST', '/api/clients', {
    name: 'Cliente de búsqueda EFT-04',
    company: 'Empresa sintética EFT-04',
    email,
    address: 'Dirección de prueba 45'
  });
  expect(created.status).toBe(201);
  const clientId = JSON.parse(created.body).id;

  let clientListRequests = 0;
  page.on('request', (request) => {
    if (request.url().includes('/api/clients?limit=')) clientListRequests += 1;
  });
  try {
    await openClients(page);
    const search = page.getByRole('searchbox', { name: 'Buscar en esta página' });
    await search.fill(email);
    await expect(page.getByRole('row').filter({ hasText: email })).toBeVisible();
    const requestCountAfterSearch = clientListRequests;

    await search.fill("' OR '1'='1");
    await expect(page.getByText('No hay coincidencias.')).toBeVisible();
    expect(clientListRequests).toBe(requestCountAfterSearch);
  } finally {
    await apiRequest(page, token, 'DELETE', `/api/clients/${clientId}`);
  }
});
