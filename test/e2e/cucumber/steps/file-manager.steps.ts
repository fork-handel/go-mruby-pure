import {Given, When} from '@cucumber/cucumber';

import {testID, type E2EWorld} from '../test_interface';
import {
    createFile,
    createFolder,
    createShortcut,
    deleteFile,
    getPersonalDrive,
    resetFolder,
    setVaultLocked,
    shareWithMe,
    trash,
} from '../support';

Given(
    /^the (\w+) "([^"]*)"(?: to "([^"]*)")? exists in "([^"]*)" in the "([^"]*)" space$/,
    async function (word: string, name: string, url: string | undefined, path: string, _space: string) {
        try {
            const driveId = await (await getPersonalDrive()).id;
            const target = path === '/' ? name : `${path}/${name}`;
            if (word === 'folder') {
                // A leftover folder may hold stale contents: empty it (see resetFolder).
                await resetFolder(driveId, target);
            } else if (word === 'shortcut') {
                await createShortcut(driveId, target, url ?? '');
            } else {
                await createFile(driveId, target);
            }
        } catch (error) {
            throw new Error(
                `create(${word} ${name}) failed: ${error instanceof Error ? error.message : String(error)}`,
                {
                    cause: error,
                },
            );
        }
    },
);

Given(
    /^the (\w+) "([^"]*)" doesn't exist in "([^"]*)" in the "([^"]*)" space$/,
    async function (_word: string, name: string, path: string, _space: string) {
        try {
            const driveId = await (await getPersonalDrive()).id;
            const target = path === '/' ? name : `${path}/${name}`;
            await deleteFile(driveId, target);
        } catch (error) {
            throw new Error(`delete(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
                cause: error,
            });
        }
    },
);

Given(
    /^the (\w+) "([^"]*)" is in the trash in the "([^"]*)" space$/,
    async function (_word: string, name: string, _space: string) {
        try {
            const driveId = await (await getPersonalDrive()).id;
            try {
                await trash(driveId, name);
            } catch {
                if (_word === 'folder') {
                    await createFolder(driveId, name);
                } else {
                    await createFile(driveId, name);
                }
                await trash(driveId, name);
            }
        } catch (error) {
            throw new Error(`trash(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
                cause: error,
            });
        }
    },
);

Given('the file {string} is shared with me', async function (this: E2EWorld, name: string) {
    await shareWithMe(name);
});

Given('the file {string} is shared with me and synced', async function (this: E2EWorld, name: string) {
    await shareWithMe(name, {synced: true});
});

Given('the folder {string} is shared with me', async function (this: E2EWorld, name: string) {
    await shareWithMe(name);
});

Given('the folder {string} is shared with me and synced', async function (this: E2EWorld, name: string) {
    await shareWithMe(name, {synced: true});
});

Given('a locked vault root exists', async function (this: E2EWorld) {
    await setVaultLocked(true);
});

Given('an unlocked vault root exists', async function (this: E2EWorld) {
    await setVaultLocked(false);
});

When('I add a link', async function (this: E2EWorld) {
    await this.click(testID('Add link'));
});

When('I add the tag {string}', async function (this: E2EWorld, tag: string) {
    await this.fill(testID('Tags'), tag);
    await this.press('Enter');
});
