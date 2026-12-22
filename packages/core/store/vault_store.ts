import {BehaviorSubject} from 'rxjs';

/**
 * rclone-crypt vault state. The passphrase is held in memory only and never
 * persisted — it is the encryption key, not a credential the server can revoke.
 *
 * Category B (process-local, secret): the BehaviorSubject carries only
 * non-secret state. The passphrase stays module-private and is never put in a
 * snapshot, persisted, or exposed via the subject.
 */
export type VaultState = {
    root: string | null;
    unlocked: boolean;
};

const defaultState: VaultState = {root: null, unlocked: false};

export const subject = new BehaviorSubject<VaultState>(defaultState);

let passphrase: string | null = null;

export const getVault = () => subject.value;

export const isVaultUnlocked = () => subject.value.unlocked;

export const getVaultRoot = () => subject.value.root;

export function unlockVault(root: string, secret: string) {
    passphrase = secret;
    subject.next({root, unlocked: true});
}

export function lockVault() {
    passphrase = null;
    subject.next({...subject.value, unlocked: false});
}

/** Kept out of the subject so it never lands in a snapshot or a devtools dump. */
export const vaultPassphrase = () => passphrase;

/** Test/helper reset: clears all vault state including root. */
export function resetVault() {
    passphrase = null;
    subject.next(defaultState);
}
