jest.mock('@plaatfm/extension-system/extension-points', () => ({
    APP_RCLONE_CRYPT_VAULT: 'app.rclone-crypt.vault',
    extensionPoint: jest.fn(() => ({vault: []})),
}));

import {
    getVault,
    getVaultRoot,
    isVaultUnlocked,
    lockVault,
    resetVault,
    subject,
    unlockVault,
    vaultPassphrase,
} from '@plaatfm/core/store/vault_store';
import {isInsideVault, vaultRoot} from '@plaatfm/core/utils/vault';

describe('vault_store', () => {
    beforeEach(() => {
        resetVault();
    });

    it('starts locked', () => {
        expect(getVault()).toEqual({root: null, unlocked: false});
        expect(isVaultUnlocked()).toBe(false);
        expect(vaultPassphrase()).toBeNull();
    });

    it('unlock stores passphrase privately and marks unlocked', () => {
        unlockVault('/Vault', 'secret');
        expect(getVault()).toEqual({root: '/Vault', unlocked: true});
        expect(getVaultRoot()).toBe('/Vault');
        expect(vaultPassphrase()).toBe('secret');
    });

    it('lock clears passphrase but keeps root', () => {
        unlockVault('/Vault', 'secret');
        lockVault();
        expect(isVaultUnlocked()).toBe(false);
        expect(vaultPassphrase()).toBeNull();
        expect(getVaultRoot()).toBe('/Vault');
    });

    it('never mutates in place: each change emits a new state object', () => {
        const before = getVault();
        unlockVault('/Vault', 'secret');
        const afterUnlock = getVault();
        expect(afterUnlock).not.toBe(before);
        expect(before.unlocked).toBe(false);

        lockVault();
        expect(getVault()).not.toBe(afterUnlock);
        expect(afterUnlock.unlocked).toBe(true);
    });

    it('notifies subscribers on every change', () => {
        const seen: boolean[] = [];
        const sub = subject.subscribe((state) => seen.push(state.unlocked));
        unlockVault('/Vault', 'secret');
        lockVault();
        sub.unsubscribe();
        expect(seen).toEqual([false, true, false]);
    });

    it('isInsideVault matches the unlocked root', () => {
        unlockVault('/Vault', 'secret');
        expect(vaultRoot()).toBe('/Vault');
        expect(isInsideVault('/Vault')).toBe(true);
        expect(isInsideVault('/Vault/file.txt')).toBe(true);
        expect(isInsideVault('/Other')).toBe(false);
    });
});
