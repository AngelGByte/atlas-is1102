const {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomUUID
} = require('node:crypto');
const path = require('node:path');
const { getEncryptionKey } = require('./crypto');

const publicDirectory = path.resolve(__dirname, '..', 'public');
const storageDirectory = path.resolve(
  process.env.DOCUMENT_STORAGE_PATH || path.join(__dirname, '..', 'storage', 'contracts')
);
const publicRelativeStoragePath = path.relative(publicDirectory, storageDirectory);

if (publicRelativeStoragePath === '' ||
    (!publicRelativeStoragePath.startsWith('..') && !path.isAbsolute(publicRelativeStoragePath))) {
  throw new Error('DOCUMENT_STORAGE_PATH must be outside the public directory.');
}

function sanitizeFileName(input) {
  if (typeof input !== 'string' || input.length === 0 || input.length > 512) {
    const error = new Error('Nombre de archivo inválido.');
    error.status = 400;
    throw error;
  }
  const basename = input.replace(/\\/g, '/').split('/').pop();
  const sanitized = basename
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 180);
  if (!sanitized || !sanitized.toLowerCase().endsWith('.pdf')) {
    const error = new Error('El archivo debe tener extensión .pdf.');
    error.status = 400;
    throw error;
  }
  return sanitized;
}

function createStorageId() {
  return randomUUID();
}

function getStoragePath(storageId) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(storageId)) {
    throw new Error('Identificador interno de archivo inválido.');
  }
  const filePath = path.resolve(storageDirectory, `${storageId}.enc`);
  const relativePath = path.relative(storageDirectory, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    throw new Error('La ruta del archivo sale del directorio de almacenamiento.');
  }
  return filePath;
}

function encryptFile(content, secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(secret), iv);
  const ciphertext = Buffer.concat([cipher.update(content), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]);
}

function decryptFile(payload, secret) {
  if (payload.length < 28) throw new Error('El archivo cifrado está incompleto.');
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const ciphertext = payload.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', getEncryptionKey(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

module.exports = {
  createStorageId,
  decryptFile,
  encryptFile,
  getStoragePath,
  sanitizeFileName,
  storageDirectory
};
