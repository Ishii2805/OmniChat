/**
 * Encrypt a plaintext string using AES-256-GCM.
 * Returns a base64 string: salt(16) + iv(12) + authTag(16) + ciphertext
 */
export declare function encrypt(plaintext: string, masterKey?: string): string;
/**
 * Decrypt a base64 string previously encrypted with `encrypt()`.
 */
export declare function decrypt(ciphertext: string, masterKey?: string): string;
/**
 * Safely encrypt a value — returns null if input is null/undefined.
 */
export declare function encryptNullable(value: string | null | undefined): string | null;
/**
 * Safely decrypt a value — returns null if input is null/undefined.
 */
export declare function decryptNullable(value: string | null | undefined): string | null;
//# sourceMappingURL=encrypt.d.ts.map