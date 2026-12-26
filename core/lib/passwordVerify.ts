import { argon2Verify } from 'hash-wasm';

/**
 * Verify an admin password hash.
 * Native FXServer VerifyPasswordHash only handles bcrypt ($2...).
 * Migrated master accounts may carry Argon2 hashes, verify those via WASM.
 */
export default async function verifyAdminPassword(password: string, hash: string): Promise<boolean> {
    if (hash.startsWith('$argon2')) {
        try {
            return await argon2Verify({ password, hash });
        } catch {
            return false;
        }
    }
    return VerifyPasswordHash(password, hash);
}
