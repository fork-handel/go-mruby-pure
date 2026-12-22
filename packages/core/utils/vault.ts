import {isInsideVault as isInside, vaultEngine} from '@plaatfm/extension-system/vault';
import {getVaultRoot} from '@plaatfm/core/store/vault_store';

/** The unlocked root, else whatever the registered engine declares. */
export const vaultRoot = () => getVaultRoot() || vaultEngine()?.vaultRoot || null;

export const isInsideVault = (path: string) => isInside(path, vaultRoot());
