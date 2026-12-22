import {APP_RCLONE_CRYPT_VAULT, payload, registered} from '@plaatfm/extension-system/extension-points';
import type {VaultExtension} from '@plaatfm/extension-system/extension-types';

/**
 * The engine registered at `app.rclone-crypt.vault`: it declares the vault root
 * and owns path mapping. Its `encryptPath`/`decryptPath` are still identities —
 * see screens/logged_in/vault/UnlockVault.tsx on why this port refuses to
 * unlock until rclone-crypt's integrity check is ported.
 */
export const vaultEngine = () => {
    const extension = registered(APP_RCLONE_CRYPT_VAULT)[0];
    return extension && (payload(APP_RCLONE_CRYPT_VAULT, extension) as VaultExtension['vault']);
};

/** Mirrors isInsideVaultRoot() in web-runtime's vault route guard. */
export function isInsideVault(path: string, vaultRoot?: string | null) {
    if (!vaultRoot) {
        return false;
    }
    return path === vaultRoot || path.startsWith(`${vaultRoot}/`);
}
