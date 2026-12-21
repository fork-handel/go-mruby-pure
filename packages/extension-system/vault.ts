import {APP_RCLONE_CRYPT_VAULT, extensionPoint} from '@plaatfm/extension-system/extension-points';
import {getVaultRoot} from '@/store/vault_store';

/**
 * The engine registered at `app.rclone-crypt.vault`: it declares the vault root
 * and owns path mapping. Its `encryptPath`/`decryptPath` are still identities —
 * see components/logged_in/vault/UnlockVault.tsx on why this port refuses to
 * unlock until rclone-crypt's integrity check is ported.
 */
export const vaultEngine = () => extensionPoint(APP_RCLONE_CRYPT_VAULT).vault[0];

/** The unlocked root, else whatever the registered engine declares. */
export const vaultRoot = () => getVaultRoot() || vaultEngine()?.vaultRoot || null;

/** Mirrors isInsideVaultRoot() in web-runtime's vault route guard. */
export function isInsideVault(path: string) {
    const vaultRootPath = vaultRoot();
    if (!vaultRootPath) {
        return false;
    }
    return path === vaultRootPath || path.startsWith(`${vaultRootPath}/`);
}
