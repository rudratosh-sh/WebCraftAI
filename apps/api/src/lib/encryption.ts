import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit IV for GCM

/**
 * Validates the ENCRYPTION_KEY environment variable.
 * Must be called during server startup before any encryption operations.
 * 
 * @throws {Error} If ENCRYPTION_KEY is missing, not 64 hex chars, or invalid format
 */
export function validateEncryptionKey(): void {
  const key = process.env.ENCRYPTION_KEY;
  
  if (!key) {
    throw new Error(
      'ENCRYPTION_KEY environment variable is required. ' +
      'Generate with: openssl rand -hex 32'
    );
  }
  
  if (key.length !== 64) {
    throw new Error(
      `ENCRYPTION_KEY must be exactly 64 characters (32 bytes hex-encoded). ` +
      `Current length: ${key.length}. Generate with: openssl rand -hex 32`
    );
  }
  
  if (!/^[0-9a-fA-F]+$/.test(key)) {
    throw new Error(
      'ENCRYPTION_KEY must contain only hexadecimal characters (0-9, a-f, A-F). ' +
      'Generate with: openssl rand -hex 32'
    );
  }
}

/**
 * Encrypts plaintext using AES-256-GCM.
 * Each encryption uses a random 96-bit IV, ensuring different outputs for the same input.
 * 
 * @param plaintext - The string to encrypt
 * @returns Storage format: base64(iv):base64(authTag):base64(ciphertext)
 */
export function encrypt(plaintext: string): string {
  const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
  const iv = crypto.randomBytes(IV_LENGTH);
  
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final()
  ]);
  const authTag = cipher.getAuthTag();
  
  return [
    iv.toString('base64'),
    authTag.toString('base64'),
    encrypted.toString('base64')
  ].join(':');
}

/**
 * Decrypts a stored encrypted value.
 * 
 * @param stored - Format: base64(iv):base64(authTag):base64(ciphertext)
 * @returns The original plaintext
 * @throws {Error} If format is invalid or decryption fails
 */
export function decrypt(stored: string): string {
  const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
  const parts = stored.split(':');
  
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted data format. Expected 3 colon-separated parts.');
  }
  
  const [ivB64, authTagB64, ciphertextB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(authTagB64, 'base64');
  const ciphertext = Buffer.from(ciphertextB64, 'base64');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
  ]).toString('utf8');
}
