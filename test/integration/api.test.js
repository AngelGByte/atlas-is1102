const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { PostgresRateLimitStore } = require('../../src/postgres-rate-limit-store');
require('dotenv').config();
const testDocumentStorage = path.join(os.tmpdir(), `atlas-test-documents-${process.pid}`);
process.env.DOCUMENT_STORAGE_PATH = testDocumentStorage;

const configured = Boolean(process.env.TEST_DATABASE_URL);

if (process.env.CI === 'true' && !configured) {
  test('la integración requiere TEST_DATABASE_URL en CI', () => {
    assert.ok(configured, 'TEST_DATABASE_URL debe apuntar al servicio PostgreSQL de CI.');
  });
}

test('API CRUD, roles, data protection and audit trail', { skip: !configured }, async (t) => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration-test-jwt-secret-2026';
  process.env.DATA_ENCRYPTION_SECRET = process.env.DATA_ENCRYPTION_SECRET || 'integration-test-encryption-secret-2026';
  process.env.ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@atlas.cl';
  process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'integration-admin-password-2026';

  const { app, initializeDatabase, pool } = require('../../src/server');
  await initializeDatabase();
  app.set('trust proxy', 'loopback');
  const rateLimitClientIp = `10.250.${randomBytes(2).readUInt8(0)}.${randomBytes(2).readUInt8(1)}`;
  const homepage = await request(app).get('/');
  assert.equal(homepage.status, 200);
  assert.match(homepage.headers['content-type'], /text\/html/);
  assert.match(homepage.text, /<html lang="es">/);
  const frontendRoute = await request(app).get('/clients');
  assert.equal(frontendRoute.status, 200);
  assert.match(frontendRoute.headers['content-type'], /text\/html/);
  const adminLogin = await request(app).post('/api/auth/login')
    .set('X-Forwarded-For', rateLimitClientIp)
    .send({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.body.token;
  const rateLimitStore = new PostgresRateLimitStore(pool, process.env.JWT_SECRET);
  rateLimitStore.init({ windowMs: 60 * 1000 });
  const rateLimitTestKey = `integration-${Date.now()}`;
  const rateLimitTestHash = rateLimitStore.hashKey(rateLimitTestKey);
  const concurrentHits = await Promise.all(
    Array.from({ length: 10 }, () => rateLimitStore.increment(rateLimitTestKey))
  );
  assert.deepEqual(
    concurrentHits.map(({ totalHits }) => totalHits).sort((left, right) => left - right),
    Array.from({ length: 10 }, (_, index) => index + 1)
  );
  await pool.query(
    'UPDATE login_rate_limits SET reset_at = statement_timestamp() - INTERVAL \'1 second\' WHERE rate_key = $1',
    [rateLimitTestHash]
  );
  assert.equal((await rateLimitStore.increment(rateLimitTestKey)).totalHits, 1);
  await rateLimitStore.decrement(rateLimitTestKey);
  assert.equal((await pool.query(
    'SELECT total_hits FROM login_rate_limits WHERE rate_key = $1',
    [rateLimitTestHash]
  )).rows[0].total_hits, '0');
  rateLimitStore.operations = 255;
  await rateLimitStore.increment(rateLimitTestKey);
  await rateLimitStore.resetKey(rateLimitTestKey);
  assert.equal((await pool.query(
    'SELECT rate_key FROM login_rate_limits WHERE rate_key = $1',
    [rateLimitTestHash]
  )).rowCount, 0);
  const storedAdmin = await pool.query(
    'SELECT password_hash FROM users WHERE email=$1',
    [process.env.ADMIN_EMAIL]
  );
  assert.equal(storedAdmin.rowCount, 1);
  assert.ok(storedAdmin.rows[0].password_hash.startsWith('$2'), 'La contraseña debe estar en un hash bcrypt.');
  assert.equal(
    storedAdmin.rows[0].password_hash.includes(process.env.ADMIN_PASSWORD),
    false,
    'La contraseña no debe persistirse en texto plano.'
  );
  const malformedJson = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"email":');
  assert.equal(malformedJson.status, 400);
  assert.deepEqual(malformedJson.body, { message: 'El cuerpo de la solicitud no es un JSON válido.' });
  const oversizedJson = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send(`{"payload":"${'x'.repeat(150 * 1024)}"}`);
  assert.equal(oversizedJson.status, 413);
  assert.deepEqual(oversizedJson.body, { message: 'El cuerpo de la solicitud supera el tamaño permitido.' });

  const originalPoolQuery = pool.query;
  pool.query = function (query, ...values) {
    if (query === 'SELECT 1') {
      const error = new Error('detalle interno simulado');
      error.code = 'XX000';
      return Promise.reject(error);
    }
    return originalPoolQuery.call(this, query, ...values);
  };
  let internalError;
  try {
    internalError = await request(app).get('/api/health');
  } finally {
    pool.query = originalPoolQuery;
  }
  assert.equal(internalError.status, 500);
  assert.deepEqual(internalError.body, { message: 'Ocurrió un error interno. Inténtalo nuevamente.' });

  const invalidIdRoutes = [
    ['get', '/api/empresas/invalid/clients'],
    ['get', '/api/clients/invalid'],
    ['put', '/api/clients/invalid', {}],
    ['delete', '/api/clients/invalid'],
    ['post', '/api/clients/invalid/opposition', {}],
    ['patch', '/api/clients/invalid/oppositions/1', {}],
    ['patch', '/api/clients/1/oppositions/invalid', {}],
    ['patch', '/api/clients/invalid/block', {}],
    ['patch', '/api/clients/invalid/unblock', {}],
    ['put', '/api/contracts/invalid', {}],
    ['delete', '/api/contracts/invalid'],
    ['put', '/api/documents/invalid', {}],
    ['delete', '/api/documents/invalid'],
    ['patch', '/api/users/invalid', {}]
  ];
  for (const [method, route, body] of invalidIdRoutes) {
    let invalidRequest = request(app)[method](route).set('Authorization', `Bearer ${adminToken}`);
    if (body) invalidRequest = invalidRequest.send(body);
    const invalidResponse = await invalidRequest;
    assert.equal(invalidResponse.status, 400, route);
    assert.deepEqual(invalidResponse.body, { message: 'Identificador inválido.' });
  }

  const invalidPassword = await request(app).post('/api/auth/login')
    .set('X-Forwarded-For', rateLimitClientIp)
    .send({ email: process.env.ADMIN_EMAIL, password: 'incorrecta' });
  const unknownAccount = await request(app).post('/api/auth/login')
    .set('X-Forwarded-For', rateLimitClientIp)
    .send({ email: 'ausente@example.cl', password: 'incorrecta' });
  assert.equal(invalidPassword.status, 401);
  assert.equal(unknownAccount.status, 401);
  assert.equal(invalidPassword.body.message, unknownAccount.body.message);

  const selfDemotion = await request(app).patch(`/api/users/${adminLogin.body.user.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ role: 'viewer' });
  assert.equal(selfDemotion.status, 400);
  const selfDeactivation = await request(app).patch(`/api/users/${adminLogin.body.user.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ active: false });
  assert.equal(selfDeactivation.status, 400);
  const adminUsers = await request(app).get('/api/users').set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminUsers.body.find((user) => user.id === adminLogin.body.user.id).role, 'admin');

  const createdEmail = `integration-${Date.now()}@example.cl`;
  let editorId;
  let clientId;
  let contractId;
  let documentId;
  let uploadedDocumentId;
  let uploadedStoragePath;

  t.after(async () => {
    if (documentId) await pool.query('DELETE FROM documents WHERE id=$1', [documentId]);
    if (uploadedDocumentId) await pool.query('DELETE FROM documents WHERE id=$1', [uploadedDocumentId]);
    if (contractId) await pool.query('DELETE FROM contracts WHERE id=$1', [contractId]);
    if (clientId) await pool.query('DELETE FROM client_oppositions WHERE client_id=$1', [clientId]);
    if (clientId) await pool.query('DELETE FROM clients WHERE id=$1', [clientId]);
    if (createdEmail) await pool.query('DELETE FROM users WHERE email=$1', [createdEmail]);
    await pool.end();
    await fs.rm(testDocumentStorage, { recursive: true, force: true });
  });

  const editor = await request(app).post('/api/users').set('Authorization', `Bearer ${adminToken}`).send({
    name: 'Editor de integración',
    email: createdEmail,
    password: 'Integration2026!',
    role: 'editor'
  });
  assert.equal(editor.status, 201);
  editorId = editor.body.id;

  const createClient = await request(app).post('/api/clients')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Cliente integración',
      company: 'Prueba automatizada',
      email: `client-${Date.now()}@example.cl`,
      address: 'Av. Sintética 123, Santiago',
      bankAccount: '001234567890',
      notes: 'Observaciones privadas de integración.',
      riskLevel: 'bajo'
    });
  assert.equal(createClient.status, 201);
  clientId = createClient.body.id;
  assert.equal(createClient.body.bankAccountLast4, '7890');
  assert.equal(createClient.body.blocked, false);
  assert.equal(createClient.body.address, 'Av. Sintética 123, Santiago');

  const invalidOpposition = await request(app).post(`/api/clients/${clientId}/opposition`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ reason: ' ' });
  assert.equal(invalidOpposition.status, 400);
  const missingOppositionClient = await request(app).post('/api/clients/999999999999999999/opposition')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ reason: 'Solicitud de prueba' });
  assert.equal(missingOppositionClient.status, 404);
  const createOpposition = await request(app).post(`/api/clients/${clientId}/opposition`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ reason: 'Solicita no recibir comunicaciones comerciales.' });
  assert.equal(createOpposition.status, 201);
  assert.equal(createOpposition.body.clientId, clientId);
  assert.equal(createOpposition.body.status, 'pendiente');
  assert.ok(createOpposition.body.requestedAt);
  assert.equal(createOpposition.body.reason, 'Solicita no recibir comunicaciones comerciales.');
  const oppositionId = createOpposition.body.id;
  const invalidOppositionResolution = await request(app).patch(
    `/api/clients/${clientId}/oppositions/${oppositionId}`
  ).set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'pendiente', resolutionReason: 'Decisión no válida.' });
  assert.equal(invalidOppositionResolution.status, 400);
  const missingOpposition = await request(app).patch(
    `/api/clients/${clientId}/oppositions/999999999999999999`
  ).set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'aceptada', resolutionReason: 'No existe.' });
  assert.equal(missingOpposition.status, 404);
  const resolveOpposition = await request(app).patch(
    `/api/clients/${clientId}/oppositions/${oppositionId}`
  ).set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'aceptada', resolutionReason: 'Se aplicó la restricción solicitada.' });
  assert.equal(resolveOpposition.status, 200);
  assert.equal(resolveOpposition.body.status, 'aceptada');
  assert.ok(resolveOpposition.body.resolvedAt);
  assert.equal(resolveOpposition.body.resolutionReason, 'Se aplicó la restricción solicitada.');
  const duplicateOppositionResolution = await request(app).patch(
    `/api/clients/${clientId}/oppositions/${oppositionId}`
  ).set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'rechazada', resolutionReason: 'No se debe sobrescribir.' });
  assert.equal(duplicateOppositionResolution.status, 409);
  const oppositionAudit = await pool.query(
    `SELECT action, entity_id, details FROM audit_logs
     WHERE entity='client_oppositions' AND entity_id=$1 ORDER BY id`,
    [oppositionId]
  );
  assert.deepEqual(oppositionAudit.rows.map((row) => row.action), [
    'opposition_create',
    'opposition_resolve'
  ]);
  assert.equal(oppositionAudit.rows[1].details.status, 'aceptada');

  const invalidClient = await request(app).post('/api/clients')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Inválido', company: 'Empresa', email: 'correo-inválido' });
  assert.equal(invalidClient.status, 400);

  const stored = await pool.query(
    'SELECT name_enc, company_enc, address_enc, email_enc, bank_account_enc FROM clients WHERE id=$1',
    [clientId]
  );
  assert.ok(stored.rows[0].bank_account_enc);
  assert.equal(stored.rows[0].bank_account_enc.includes('001234567890'), false);
  assert.equal(stored.rows[0].email_enc.includes('client-'), false);
  assert.equal(stored.rows[0].name_enc.includes('Cliente integración'), false);
  assert.ok(stored.rows[0].address_enc);
  assert.equal(stored.rows[0].address_enc.includes('Av. Sintética 123'), false);

  const totalClients = await pool.query('SELECT COUNT(*)::int AS total FROM clients');
  const orderedClientIds = await pool.query(
    'SELECT id FROM clients ORDER BY created_at DESC, id DESC LIMIT 2'
  );
  const firstClientPage = await request(app).get('/api/clients?limit=1&page=1')
    .set('Authorization', `Bearer ${adminToken}`);
  const secondClientPage = await request(app).get('/api/clients?limit=1&offset=1')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(firstClientPage.status, 200);
  assert.equal(secondClientPage.status, 200);
  assert.equal(Number(firstClientPage.headers['x-total-count']), totalClients.rows[0].total);
  assert.equal(Number(secondClientPage.headers['x-total-count']), totalClients.rows[0].total);
  assert.equal(firstClientPage.headers['x-page'], '1');
  assert.equal(secondClientPage.headers['x-page'], '2');
  assert.equal(firstClientPage.body[0].id, orderedClientIds.rows[0].id);
  assert.equal(secondClientPage.body[0].id, orderedClientIds.rows[1].id);
  assert.equal(Object.hasOwn(firstClientPage.body[0], 'notes'), false);
  assert.equal(firstClientPage.body[0].bankAccountLast4, '7890');
  const clientDetail = await request(app).get(`/api/clients/${clientId}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(clientDetail.status, 200);
  assert.equal(clientDetail.body.notes, 'Observaciones privadas de integración.');
  assert.equal(clientDetail.body.address, 'Av. Sintética 123, Santiago');
  const clientExport = await request(app).get(`/api/clients/${clientId}/export`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(clientExport.status, 200);
  assert.equal(clientExport.body.dataSubject.address, 'Av. Sintética 123, Santiago');
  const missingClientDetail = await request(app).get('/api/clients/999999999999999999')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(missingClientDetail.status, 404);
  const emptyClientPage = await request(app).get('/api/clients?limit=1&page=999999')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(emptyClientPage.status, 200);
  assert.equal(emptyClientPage.body.length, 0);
  assert.equal(Number(emptyClientPage.headers['x-total-count']), totalClients.rows[0].total);

  const defaultClientPage = await request(app).get('/api/clients')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(defaultClientPage.headers['x-limit'], '50');
  assert.ok(defaultClientPage.body.length <= 50);
  const maxClientPage = await request(app).get('/api/clients?limit=200&page=1')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(maxClientPage.headers['x-limit'], '200');
  assert.ok(maxClientPage.body.length <= 200);
  for (const invalidPath of [
    '/api/clients?limit=0',
    '/api/clients?limit=201',
    '/api/clients?limit=abc',
    '/api/clients?page=0',
    '/api/clients?page=abc',
    '/api/clients?offset=-1',
    '/api/clients?offset=1.5',
    '/api/clients?page=1&offset=0'
  ]) {
    const invalidPagination = await request(app).get(invalidPath)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(invalidPagination.status, 400, invalidPath);
    assert.deepEqual(invalidPagination.body, { message: 'Parámetros de paginación inválidos.' });
  }

  const editorLogin = await request(app).post('/api/auth/login')
    .set('X-Forwarded-For', rateLimitClientIp)
    .send({
    email: createdEmail,
    password: 'Integration2026!'
  });
  assert.equal(editorLogin.status, 200);
  const invalidToken = await request(app).get('/api/clients')
    .set('Authorization', 'Bearer invalid-token');
  assert.equal(invalidToken.status, 401);
  const expiredToken = jwt.sign({ id: 1 }, process.env.JWT_SECRET, {
    issuer: 'atlas',
    audience: 'atlas-web',
    expiresIn: -1
  });
  const expiredSession = await request(app).get('/api/clients')
    .set('Authorization', `Bearer ${expiredToken}`);
  assert.equal(expiredSession.status, 401);

  const repeatedFailureEmail = `repeated-${Date.now()}@example.test`;
  const repeatedFailureIp = `10.249.${randomBytes(2).readUInt8(0)}.${randomBytes(2).readUInt8(1)}`;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const failedLogin = await request(app).post('/api/auth/login')
      .set('X-Forwarded-For', repeatedFailureIp)
      .send({ email: repeatedFailureEmail, password: 'Incorrecta2026!' });
    assert.equal(failedLogin.status, 401);
  }
  const limitedLoginIp = `10.248.${randomBytes(2).readUInt8(0)}.${randomBytes(2).readUInt8(1)}`;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const failedLogin = await request(app).post('/api/auth/login')
      .set('X-Forwarded-For', limitedLoginIp)
      .send({ email: repeatedFailureEmail, password: 'Incorrecta2026!' });
    assert.equal(failedLogin.status, 401);
  }
  const rateLimitedLogin = await request(app).post('/api/auth/login')
    .set('X-Forwarded-For', limitedLoginIp)
    .send({ email: repeatedFailureEmail, password: 'Incorrecta2026!' });
  assert.equal(rateLimitedLogin.status, 429);

  const loginAlerts = await request(app).get('/api/audit?kind=alerts&type=login_failed&severity=alta')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(loginAlerts.status, 200);
  assert.ok(loginAlerts.body.some((alert) => alert.actor_email === repeatedFailureEmail));
  const rateLimitAlerts = await request(app).get('/api/audit?kind=alerts&type=rate_limited')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(rateLimitAlerts.status, 200);
  assert.ok(rateLimitAlerts.body.some((alert) => alert.alert_type === 'rate_limited'));
  const invalidTokenAlerts = await request(app).get('/api/audit?kind=alerts&type=invalid_token')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.ok(invalidTokenAlerts.body.length > 0);
  const expiredTokenAlerts = await request(app).get('/api/audit?kind=alerts&type=token_expired')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.ok(expiredTokenAlerts.body.length > 0);
  const invalidAlertFilter = await request(app).get('/api/audit?kind=alerts&severity=critical')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(invalidAlertFilter.status, 400);
  const forbiddenOpposition = await request(app).post(`/api/clients/${clientId}/opposition`)
    .set('Authorization', `Bearer ${editorLogin.body.token}`)
    .send({ reason: 'No autorizado.' });
  assert.equal(forbiddenOpposition.status, 403);
  const forbiddenOppositionResolution = await request(app).patch(
    `/api/clients/${clientId}/oppositions/${oppositionId}`
  ).set('Authorization', `Bearer ${editorLogin.body.token}`)
    .send({ status: 'rechazada', resolutionReason: 'No autorizado.' });
  assert.equal(forbiddenOppositionResolution.status, 403);
  const forbiddenBlock = await request(app).patch(`/api/clients/${clientId}/block`)
    .set('Authorization', `Bearer ${editorLogin.body.token}`)
    .send({ reason: 'No autorizado.' });
  assert.equal(forbiddenBlock.status, 403);
  const forbiddenUnblock = await request(app).patch(`/api/clients/${clientId}/unblock`)
    .set('Authorization', `Bearer ${editorLogin.body.token}`);
  assert.equal(forbiddenUnblock.status, 403);
  const forbidden = await request(app).post('/api/clients')
    .set('Authorization', `Bearer ${editorLogin.body.token}`)
    .send({ name: 'No permitido', company: 'Empresa', email: 'blocked@example.cl' });
  assert.equal(forbidden.status, 403);
  const editorDeniedAlerts = await request(app)
    .get('/api/audit?kind=alerts&type=access_denied')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.ok(editorDeniedAlerts.body.some((alert) => alert.actor_email === createdEmail));

    const editorRead = await request(app).get('/api/clients')
      .set('Authorization', `Bearer ${editorLogin.body.token}`);
    assert.equal(editorRead.status, 200);
    const forbiddenExport = await request(app).get(`/api/clients/${clientId}/export`)
      .set('Authorization', `Bearer ${editorLogin.body.token}`);
    assert.equal(forbiddenExport.status, 403);

    const contractNumber = `AT-IT-${Date.now()}`;
    const createContract = await request(app).post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        clientId,
        number: contractNumber,
        title: 'Contrato de integración',
        value: 0,
        status: 'pendiente',
        startDate: '2026-10-28',
        endDate: '2026-10-28',
        manager: 'QA'
      });
    assert.equal(createContract.status, 201);
    contractId = createContract.body.id;
    assert.equal(createContract.body.value, 0);

    const uploadRoute = `/api/contracts/${contractId}/documents/upload`;
    const pdfBytes = Buffer.from('%PDF-1.7\nsynthetic integration file\n%%EOF');
    const unauthenticatedUpload = await request(app).post(uploadRoute)
      .set('Content-Type', 'application/pdf')
      .set('X-File-Name', 'synthetic.pdf')
      .send(pdfBytes);
    assert.equal(unauthenticatedUpload.status, 401);

    const invalidPdf = await request(app).post(uploadRoute)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'application/pdf')
      .set('X-File-Name', 'renamed-executable.pdf')
      .send(Buffer.from('MZ-not-a-pdf'));
    assert.equal(invalidPdf.status, 400);

    const oversizedPdf = await request(app).post(uploadRoute)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'application/pdf')
      .set('X-File-Name', 'oversized.pdf')
      .send(Buffer.alloc(5 * 1024 * 1024 + 1, 0x41));
    assert.equal(oversizedPdf.status, 413);

    const editorUpload = await request(app).post(uploadRoute)
      .set('Authorization', `Bearer ${editorLogin.body.token}`)
      .set('Content-Type', 'application/pdf')
      .set('X-File-Name', 'forbidden.pdf')
      .send(pdfBytes);
    assert.equal(editorUpload.status, 403);

    const uploaded = await request(app).post(uploadRoute)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'application/pdf')
      .set('X-File-Name', encodeURIComponent('../../contrato-sintetico.pdf'))
      .set('X-Document-Name', encodeURIComponent('Contrato de integración'))
      .set('X-Document-Category', encodeURIComponent('Contrato'))
      .send(pdfBytes);
    assert.equal(uploaded.status, 201);
    uploadedDocumentId = uploaded.body.id;
    assert.equal(uploaded.body.fileName, 'contrato-sintetico.pdf');
    assert.equal(uploaded.body.hasFile, true);
    assert.equal(uploaded.body.name, 'Contrato de integración');

    const storedFile = await pool.query(
      'SELECT storage_id, mime_type FROM documents WHERE id=$1',
      [uploadedDocumentId]
    );
    assert.equal(storedFile.rows[0].mime_type, 'application/pdf');
    uploadedStoragePath = path.join(testDocumentStorage, `${storedFile.rows[0].storage_id}.enc`);
    const encryptedFile = await fs.readFile(uploadedStoragePath);
    assert.equal(encryptedFile.includes(pdfBytes), false);
    assert.equal(encryptedFile.subarray(0, 5).toString('ascii') === '%PDF-', false);
    const publicFileProbe = await request(app)
      .get(`/storage/contracts/${storedFile.rows[0].storage_id}.enc`);
    assert.match(publicFileProbe.headers['content-type'], /text\/html/);
    assert.equal(publicFileProbe.text.includes(encryptedFile.toString('base64')), false);

    const editorDownload = await request(app).get(`/api/documents/${uploadedDocumentId}/file`)
      .set('Authorization', `Bearer ${editorLogin.body.token}`);
    assert.equal(editorDownload.status, 403);
    const downloadParser = (response, callback) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => callback(null, Buffer.concat(chunks)));
    };
    const download = await request(app).get(`/api/documents/${uploadedDocumentId}/file`)
      .set('Authorization', `Bearer ${adminToken}`)
      .buffer(true)
      .parse(downloadParser);
    assert.equal(download.status, 200);
    assert.match(download.headers['content-type'], /^application\/pdf(?:;|$)/);
    assert.deepEqual(download.body, pdfBytes);

    const updateContract = await request(app).put(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        clientId,
        number: contractNumber,
        title: 'Contrato actualizado',
        value: 100,
        status: 'activo',
        startDate: '2026-10-28',
        endDate: '2026-10-28',
        manager: 'QA'
      });
    assert.equal(updateContract.status, 200);
    assert.equal(updateContract.body.title, 'Contrato actualizado');

    const createDocument = await request(app).post('/api/documents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        contractId,
        name: 'Documento de integración',
        category: 'Contrato',
        fileName: 'contrato-test.pdf'
      });
    assert.equal(createDocument.status, 201);
    documentId = createDocument.body.id;

    const dataExport = await request(app).get(`/api/clients/${clientId}/export`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(dataExport.status, 200);
    assert.equal(dataExport.body.dataSubject.id, clientId);
    assert.equal(dataExport.body.dataSubject.bankAccountLast4, '7890');
    assert.equal(dataExport.body.contracts.some((contract) => contract.id === contractId), true);
    assert.equal(dataExport.body.documents.some((document) => document.id === documentId), true);
    assert.equal(JSON.stringify(dataExport.body).includes('001234567890'), false);
    const exportAudit = await pool.query(
      `SELECT action, entity, entity_id, details FROM audit_logs
       WHERE actor_id=$1 AND action='export' AND entity='clients' AND entity_id=$2
       ORDER BY created_at DESC LIMIT 1`,
      [adminLogin.body.user.id, clientId]
    );
    assert.equal(exportAudit.rowCount, 1);
    assert.equal(exportAudit.rows[0].details.format, 'json');

    const updateDocument = await request(app).put(`/api/documents/${documentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        contractId,
        name: 'Documento actualizado',
        category: 'Anexo',
        fileName: 'anexo-test.pdf',
        status: 'aprobado'
      });
    assert.equal(updateDocument.status, 200);
    assert.equal(updateDocument.body.status, 'aprobado');

    const updateClient = await request(app).put(`/api/clients/${clientId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Cliente integración actualizado',
        company: 'Prueba automatizada',
        email: `client-${Date.now()}@example.cl`,
        riskLevel: 'medio'
      });
    assert.equal(updateClient.status, 200);
    assert.equal(updateClient.body.bankAccountLast4, '7890');

    const invalidBlock = await request(app).patch(`/api/clients/${clientId}/block`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: '' });
    assert.equal(invalidBlock.status, 400);
    const missingBlock = await request(app).patch('/api/clients/999999999999999999/block')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Motivo de prueba.' });
    assert.equal(missingBlock.status, 404);
    const missingUnblock = await request(app).patch('/api/clients/999999999999999999/unblock')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(missingUnblock.status, 404);
    const blockedClient = await request(app).patch(`/api/clients/${clientId}/block`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Revisión administrativa solicitada.' });
    assert.equal(blockedClient.status, 200);
    assert.equal(blockedClient.body.blocked, true);
    assert.equal(blockedClient.body.blockedReason, 'Revisión administrativa solicitada.');
    assert.ok(blockedClient.body.blockedAt);
    const defaultListWithBlocked = await request(app).get('/api/clients?limit=200&page=1')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(defaultListWithBlocked.body.some((client) => client.id === clientId), false);
    const unblockedClientCount = await pool.query(
      'SELECT COUNT(*)::int AS total FROM clients WHERE blocked=FALSE'
    );
    assert.equal(Number(defaultListWithBlocked.headers['x-total-count']), unblockedClientCount.rows[0].total);
    const includeBlockedList = await request(app).get('/api/clients?includeBlocked=true')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(includeBlockedList.status, 200);
    assert.equal(includeBlockedList.body.some((client) => client.id === clientId && client.blocked), true);
    const editorIncludeBlocked = await request(app).get('/api/clients?includeBlocked=true')
      .set('Authorization', `Bearer ${editorLogin.body.token}`);
    assert.equal(editorIncludeBlocked.status, 403);
    const editorBlockedDetail = await request(app).get(`/api/clients/${clientId}`)
      .set('Authorization', `Bearer ${editorLogin.body.token}`);
    assert.equal(editorBlockedDetail.status, 404);
    const invalidIncludeBlocked = await request(app).get('/api/clients?includeBlocked=yes')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(invalidIncludeBlocked.status, 400);
    const blockedUpdate = await request(app).put(`/api/clients/${clientId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Cliente bloqueado',
        company: 'Prueba automatizada',
        email: `client-${Date.now()}@example.cl`,
        riskLevel: 'medio'
      });
    assert.equal(blockedUpdate.status, 409);
    const blockedDelete = await request(app).delete(`/api/clients/${clientId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(blockedDelete.status, 409);
    const blockedExport = await request(app).get(`/api/clients/${clientId}/export`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(blockedExport.status, 200);
    const blockAudit = await pool.query(
      `SELECT action FROM audit_logs
       WHERE entity='clients' AND entity_id=$1 AND action='block'`,
      [clientId]
    );
    assert.equal(blockAudit.rowCount, 1);
    const unblockedClient = await request(app).patch(`/api/clients/${clientId}/unblock`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(unblockedClient.status, 200);
    assert.equal(unblockedClient.body.blocked, false);
    assert.equal(unblockedClient.body.blockedAt, null);
    assert.equal(unblockedClient.body.blockedReason, null);
    const duplicateUnblock = await request(app).patch(`/api/clients/${clientId}/unblock`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(duplicateUnblock.status, 409);
    const unblockedUpdate = await request(app).put(`/api/clients/${clientId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Cliente integración desbloqueado',
        company: 'Prueba automatizada',
        email: `client-${Date.now()}@example.cl`,
        riskLevel: 'medio'
      });
    assert.equal(unblockedUpdate.status, 200);
    const blockAuditEvents = await pool.query(
      `SELECT action FROM audit_logs
       WHERE entity='clients' AND entity_id=$1 AND action IN ('block', 'unblock') ORDER BY id`,
      [clientId]
    );
    assert.deepEqual(blockAuditEvents.rows.map((row) => row.action), ['block', 'unblock']);

    const audit = await request(app).get('/api/audit').set('Authorization', `Bearer ${adminToken}`);
    assert.equal(audit.status, 200);
    assert.ok(audit.body.some((entry) => entry.entity === 'clients' && entry.entity_id === clientId));
    assert.ok(audit.body.some((entry) => entry.entity === 'contracts' && entry.entity_id === contractId));
    assert.ok(audit.body.some((entry) => entry.entity === 'documents' && entry.entity_id === documentId));
    const fileAudit = await pool.query(
      `SELECT action FROM audit_logs WHERE entity='documents' AND entity_id=$1 ORDER BY id`,
      [uploadedDocumentId]
    );
    assert.deepEqual(fileAudit.rows.map((row) => row.action), ['upload', 'download']);

    assert.equal((await request(app).delete(`/api/documents/${uploadedDocumentId}`)
      .set('Authorization', `Bearer ${adminToken}`)).status, 204);
    uploadedDocumentId = null;
    await assert.rejects(fs.access(uploadedStoragePath));
    assert.equal((await request(app).delete(`/api/documents/${documentId}`)
      .set('Authorization', `Bearer ${adminToken}`)).status, 204);
    documentId = null;
    assert.equal((await request(app).delete(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${adminToken}`)).status, 204);
    contractId = null;
    await pool.query('DELETE FROM client_oppositions WHERE client_id=$1', [clientId]);
    assert.equal((await request(app).delete(`/api/clients/${clientId}`)
      .set('Authorization', `Bearer ${adminToken}`)).status, 204);
    clientId = null;

    const revoked = await request(app).patch(`/api/users/${editorId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ active: false });
  assert.equal(revoked.status, 200);
  const revokedRequest = await request(app).get('/api/clients')
    .set('Authorization', `Bearer ${editorLogin.body.token}`);
  assert.equal(revokedRequest.status, 401);

  const oldAuditEmail = `retention-${Date.now()}@example.cl`;
  const recentAuditEmail = `retention-recent-${Date.now()}@example.cl`;
  await pool.query(
    `INSERT INTO audit_logs (actor_email, action, entity, details, created_at)
     VALUES ($1, 'update', 'clients', '{}', NOW() - INTERVAL '2 days')`,
    [oldAuditEmail]
  );
  await pool.query(
    `INSERT INTO audit_logs (actor_email, action, entity, details, created_at)
     VALUES ($1, 'update', 'clients', '{}', NOW())`,
    [recentAuditEmail]
  );
  const purge = spawnSync(process.execPath, ['scripts/retention-purge.js'], {
    encoding: 'utf8',
    env: {
      ...process.env,
      DATABASE_URL: process.env.TEST_DATABASE_URL,
      AUDIT_RETENTION_DAYS: '1'
    }
  });
  assert.equal(purge.status, 0, purge.stderr || purge.stdout);
  const deletedAudit = await pool.query('SELECT id FROM audit_logs WHERE actor_email=$1', [oldAuditEmail]);
  assert.equal(deletedAudit.rowCount, 0);
  const retainedAudit = await pool.query('SELECT id FROM audit_logs WHERE actor_email=$1', [recentAuditEmail]);
  assert.equal(retainedAudit.rowCount, 1);
  const purgeAudit = await pool.query(
    `SELECT details FROM audit_logs
     WHERE actor_email='sistema-retencion@atlas.local' AND action='purge'
     ORDER BY created_at DESC LIMIT 1`
  );
  assert.ok(purgeAudit.rows.length > 0);
  assert.equal(purgeAudit.rows[0].details.retentionDays, 1);
  assert.ok(purgeAudit.rows[0].details.deletedCount >= 1);
});
