"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encrypt = encrypt;
exports.decrypt = decrypt;
exports.encryptNullable = encryptNullable;
exports.decryptNullable = decryptNullable;
const crypto_1 = require("crypto");
const ALGORITHM = "aes-256-gcm";
const KEY_LEN = 32;
const SALT_LEN = 16;
const IV_LEN = 12;
const AUTH_TAG_LEN = 16;
/**
 * Derive a 32-byte encryption key from the master key + user-specific salt.
 * Uses scrypt so brute-force is expensive.
 */
function deriveKey(masterKey, salt) {
    return (0, crypto_1.scryptSync)(masterKey, salt, KEY_LEN);
}
/**
 * Encrypt a plaintext string using AES-256-GCM.
 * Returns a base64 string: salt(16) + iv(12) + authTag(16) + ciphertext
 */
function encrypt(plaintext, masterKey) {
    const key = masterKey ?? process.env.ENCRYPTION_KEY;
    if (!key)
        throw new Error("ENCRYPTION_KEY env variable is not set");
    const salt = (0, crypto_1.randomBytes)(SALT_LEN);
    const iv = (0, crypto_1.randomBytes)(IV_LEN);
    const derivedKey = deriveKey(key, salt);
    const cipher = (0, crypto_1.createCipheriv)(ALGORITHM, derivedKey, iv, {
        authTagLength: AUTH_TAG_LEN,
    });
    const encrypted = Buffer.concat([
        cipher.update(plaintext, "utf8"),
        cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    // Concatenate: salt | iv | authTag | ciphertext
    const combined = Buffer.concat([salt, iv, authTag, encrypted]);
    return combined.toString("base64");
}
/**
 * Decrypt a base64 string previously encrypted with `encrypt()`.
 */
function decrypt(ciphertext, masterKey) {
    const key = masterKey ?? process.env.ENCRYPTION_KEY;
    if (!key)
        throw new Error("ENCRYPTION_KEY env variable is not set");
    const combined = Buffer.from(ciphertext, "base64");
    let offset = 0;
    const salt = combined.subarray(offset, (offset += SALT_LEN));
    const iv = combined.subarray(offset, (offset += IV_LEN));
    const authTag = combined.subarray(offset, (offset += AUTH_TAG_LEN));
    const encrypted = combined.subarray(offset);
    const derivedKey = deriveKey(key, salt);
    const decipher = (0, crypto_1.createDecipheriv)(ALGORITHM, derivedKey, iv, {
        authTagLength: AUTH_TAG_LEN,
    });
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
}
/**
 * Safely encrypt a value — returns null if input is null/undefined.
 */
function encryptNullable(value) {
    if (value == null)
        return null;
    return encrypt(value);
}
/**
 * Safely decrypt a value — returns null if input is null/undefined.
 */
function decryptNullable(value) {
    if (value == null)
        return null;
    return decrypt(value);
}
//# sourceMappingURL=encrypt.js.map