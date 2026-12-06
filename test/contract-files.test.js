const test = require('node:test');
const assert = require('node:assert/strict');
const { decryptFile, encryptFile, sanitizeFileName } = require('../src/contract-files');

const secret = 'unit-test-contract-encryption-secret';

test('encrypts PDF bytes with authenticated encryption and rejects tampering', () => {
  const content = Buffer.from('%PDF-1.7\nsynthetic content\n%%EOF');
  const encrypted = encryptFile(content, secret);
  assert.notDeepEqual(encrypted, content);
  assert.equal(encrypted.includes(content), false);
  assert.deepEqual(decryptFile(encrypted, secret), content);

  encrypted[encrypted.length - 1] ^= 0x01;
  assert.throws(() => decryptFile(encrypted, secret));
});

test('sanitizes path traversal from an uploaded PDF filename', () => {
  assert.equal(sanitizeFileName('../../contrato-prueba.pdf'), 'contrato-prueba.pdf');
  assert.equal(sanitizeFileName('..\\..\\contrato-prueba.pdf'), 'contrato-prueba.pdf');
  assert.throws(() => sanitizeFileName('payload.exe'), { status: 400 });
});
