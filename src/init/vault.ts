import NetworkManager from '@plaatfm/core/managers/network_manager';
import {extensionState} from '@plaatfm/extension-system/extension-types';
import {vaultRoot} from '@plaatfm/core/utils/vault';
import {subject} from '@plaatfm/core/store/vault_store';

/** The clients mark what they parse as in the vault, so they follow the unlocked root and the engine's declared one. */
const configure = () => NetworkManager.setVaultRoot(vaultRoot());

subject.subscribe(configure);
extensionState.subscribe(configure);
