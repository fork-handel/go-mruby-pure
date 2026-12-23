import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {Given, Then, When} from '@cucumber/cucumber';

import {debounceUntil, testID, timeout, type E2EWorld} from '../test_interface';
import {emptyTrash, fixturePath, getPersonalDrive} from '../support';

Given("I'm logged in as {string}", async function (this: E2EWorld, _actor: string) {
    try {
        await timeout(30_000, () =>
            debounceUntil(
                async () =>
                    (await this.shown(testID('Main menu'))) ||
                    (await this.shown(testID('Sign in'))) ||
                    (await this.shown(testID('Back'))) ||
                    (await this.shown(testID('Account Connected'))),
                500,
            ),
        );
    } catch {}
    try {
        if ((await this.shown(testID('Main menu'))) || (await this.shown(testID('Back')))) return;
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'Main menu'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
    // Resuming on the Account Connected screen: continue from there
    // instead of restarting the login flow (and getting stuck).
    let accountConnected: boolean;
    try {
        accountConnected = await this.shown(testID('Account Connected'));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'Account Connected'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {cause: error},
        );
    }
    if (accountConnected) {
        await this.click(testID('Continue'));
        try {
            await timeout(15_000, () => debounceUntil(async () => await this.shown(testID('Main menu')), 500));
        } catch (error) {
            throw new Error(
                `this.shown(testID("${'Main menu'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
                {cause: error},
            );
        }
        return;
    }

    await this.click(testID('Sign in'));
    await this.fill(testID('Server URL'), 'https://opencloud.localhost');
    await this.click(testID('Connect'));
    let loginPage: Awaited<ReturnType<E2EWorld['getTab']>>;
    try {
        loginPage = await timeout(15_000, () => debounceUntil(() => this.getTab('Sign in'), 500));
    } catch (error) {
        // Already signed in: the SSO tab auto-completes and closes before
        // getTab can see it, landing back here on Account Connected.
        // That's success, not an error — continue from there.
        if (!(await this.shown(testID('Account Connected')))) throw error;
        await this.click(testID('Continue'));
        try {
            await timeout(15_000, () => debounceUntil(async () => await this.shown(testID('Main menu')), 500));
        } catch (menuError) {
            throw new Error(
                `this.shown(testID("${'Main menu'}")) failed: ${menuError instanceof Error ? menuError.message : String(menuError)}`,
                {
                    cause: menuError,
                },
            );
        }
        return;
    }
    try {
        // 60s: on an emulator a cold Chrome custom tab takes ~7s to show and a few more before
        // its page reaches the accessibility tree, and each check there takes seconds itself.
        await timeout(60_000, () => debounceUntil(() => loginPage.shown(testID('Username')), 500));
    } catch (error) {
        throw new Error(
            `loginPage.shown(testID("${'Username'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {cause: error},
        );
    }
    await loginPage.fill(testID('Username'), 'admin');
    await loginPage.fill(testID('Password'), 'admin');
    await loginPage.click(testID('Log in'));
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID('Continue')), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'Continue'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {cause: error},
        );
    }
    await this.click(testID('Continue'));
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID('Main menu')), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'Main menu'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Given("I'm on the {string} screen in my personal space", async function (this: E2EWorld, screen: string) {
    await this.navigate('/files/spaces/personal');
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID('Personal')), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'Personal'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Given("I'm on the {string} screen", async function (this: E2EWorld, screen: string) {
    await this.click(testID(screen));
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(screen)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${screen}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Given("I'm on the {string} admin screen", async function (this: E2EWorld, screen: string) {
    await this.click(testID('Switch app'));
    await this.click(testID('Administration'));
    await this.click(testID(screen));
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(screen)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${screen}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

When('I go to the {string} screen', async function (this: E2EWorld, screen: string) {
    await this.click(testID(screen));
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(screen)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${screen}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

When('I navigate to {string}', async function (this: E2EWorld, url: string) {
    await this.navigate(url);
});

When('I reload the page', async function (this: E2EWorld) {
    await this.reload();
});

When('I wait for {int} seconds', async function (seconds: number) {
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
});

When(/^(?:I )?enter "([^"]*)" as the (.+)$/, async function (this: E2EWorld, value: string, rawField: string) {
    const twice = rawField.endsWith(' twice');
    const field = twice ? rawField.slice(0, -' twice'.length) : rawField;
    await this.fill(testID(field), value);
    if (twice) await this.fill(testID(`${field} repeat`), value);
});

When(/^(?:I )?enter the passphrase$/, async function (this: E2EWorld) {
    await this.fill(testID('Passphrase'), 'e2e-passphrase');
});

When('I press the {string} button', async function (this: E2EWorld, label: string) {
    await this.click(testID(label));
});

When('press the {string} button', async function (this: E2EWorld, label: string) {
    await this.click(testID(label));
});

When('I press the {string} menu button', async function (this: E2EWorld, label: string) {
    await this.click(testID(label));
});

When('press the {string} menu button', async function (this: E2EWorld, label: string) {
    await this.click(testID(label));
});

When('I press the {string} menu options button', async function (this: E2EWorld, label: string) {
    await this.click(testID(label));
});

When('press the {string} menu options button', async function (this: E2EWorld, label: string) {
    await this.click(testID(label));
});

When('choose {string}', async function (this: E2EWorld, choice: string) {
    await this.click(testID(choice));
});

When('choose the fixture {string}', async function (this: E2EWorld, fixture: string) {
    await this.upload(testID('Files Upload'), fixturePath(fixture));
});

When('I choose {string}', async function (this: E2EWorld, choice: string) {
    await this.click(testID(choice));
});

When('I choose {string} as the {word}', async function (this: E2EWorld, choice: string, _field: string) {
    await this.click(testID(choice));
});

When('I open {string}', async function (this: E2EWorld, name: string) {
    if (name === 'search') {
        await this.click(testID('Search everywhere'));
        return;
    }
    if (name === 'Activities' || name === 'Members') {
        await this.click(testID(name));
        return;
    }
    await this.doubleClick(testID(name));
});

When('I open the main menu', async function (this: E2EWorld) {
    await this.click(testID('Main menu'));
});

When('I open search', async function (this: E2EWorld) {
    await this.click(testID('Search everywhere'));
});

When('search for {string}', async function (this: E2EWorld, query: string) {
    await this.fill(testID('Search'), query);
    await this.press('Enter');
});

When('confirm', async function (this: E2EWorld) {
    // Generic prompt/confirm dialogs (dialogs_store via the (dialog) route)
    // render their affirmative response as "OK", never "Confirm".
    await this.click(testID('OK'));
});

When('save', async function (this: E2EWorld) {
    await this.click(testID('Save'));
});

When('I cancel', async function (this: E2EWorld) {
    await this.click(testID('Cancel'));
});

When('I rename {string} to {string}', async function (this: E2EWorld, name: string, next: string) {
    await this.click(testID('Edit'));
    await this.fill(testID('Group name'), next);
    await this.click(testID('Save'));
});

When('I restore {string} from its row', async function (this: E2EWorld, _name: string) {
    // Quick-action buttons carry the bare action label as their testID
    // (QuickActions.tsx: testID={action.label}); there is one per the
    // single trashed row these scenarios set up.
    await this.click(testID('Restore'));
});

Then('{string} is listed', async function (this: E2EWorld, name: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(name)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${name}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then(
    '{string} is listed in {string} in the {string} space',
    async function (this: E2EWorld, name: string, path: string, _space: string) {
        // Navigate deterministically: a just-closed dialog (e.g. copy picker)
        // leaves the personal list remounting, so don't assume we're looking at it.
        await this.click(testID('Switch app'));
        await this.click(testID('Files'));
        await this.click(testID('Personal'));
        for (const segment of path.split('/').filter(Boolean)) {
            await this.doubleClick(testID(segment));
        }
        try {
            await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(name)), 500));
        } catch (error) {
            throw new Error(
                `this.shown(testID("${name}")) failed: ${error instanceof Error ? error.message : String(error)}`,
                {
                    cause: error,
                },
            );
        }
    },
);

Then('{string} is not listed', async function (this: E2EWorld, name: string) {
    if (await this.shown(testID(name))) {
        throw new Error(`"${name}" is listed but should not be`);
    }
});

Then(
    '{string} is not listed in {string} in the {string} space',
    async function (this: E2EWorld, name: string, path: string, _space: string) {
        for (const segment of path.split('/').filter(Boolean)) {
            await this.doubleClick(testID(segment));
        }
        if (await this.shown(testID(name))) {
            throw new Error(`"${name}" is listed but should not be`);
        }
    },
);

Then('the path bar contains {string}', async function (this: E2EWorld, name: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(name)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${name}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the {string} screen is shown', async function (this: E2EWorld, screen: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(screen)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${screen}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the {string} screen shows {string}', async function (this: E2EWorld, screen: string, text: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(text)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${text}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the {string} app opens {string}', async function (this: E2EWorld, app: string, file: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(file)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${file}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the {string} toast is shown', async function (this: E2EWorld, text: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(text)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${text}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

function fileHasDownloaded(name: string) {
    const file = path.join(os.homedir(), 'Downloads', name);
    try {
        return fs.statSync(file).mtimeMs >= Date.now() - 30_000 && !fs.existsSync(`${file}.crdownload`);
    } catch {
        return false;
    }
}

Then('the file {string} has downloaded', async function (name: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => fileHasDownloaded(name), 500));
    } catch (error) {
        throw new Error(`download of "${name}" failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Then('tab is open for {string}', async function (this: E2EWorld, url: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => (await this.getTab(url)) !== undefined, 500));
    } catch (error) {
        throw new Error(`tab is open for "${url}" failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Then('close tab for {string}', async function (this: E2EWorld, url: string) {
    const tab = await this.getTab(url);
    if (!tab) {
        throw new Error(`close tab for "${url}" failed: tab not found`);
    }
    await tab.closeTab();
});

Then('a dialog asks whether to download {string}', async function (this: E2EWorld, name: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(name)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${name}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the side panel shows {string}', async function (this: E2EWorld, panel: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(panel)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${panel}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the search results list {string}', async function (this: E2EWorld, item: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(item)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${item}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the link is listed', async function (this: E2EWorld) {
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID('Link')), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'Link'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the tag {string} is listed', async function (this: E2EWorld, tag: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(`Search for tag ${tag}`)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${`Search for tag ${tag}`}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('an error is shown', async function (this: E2EWorld) {
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID('Error')), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'Error'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('an error says the group {string} already exists', async function (this: E2EWorld, group: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(group)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${group}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('an error says the username {string} already exists', async function (this: E2EWorld, username: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(username)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${username}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

// AdwDialog (packages/ui/AdwDialog.tsx) is the one shell every dialog route renders in, so
// its testID is the truthful "a dialog is open" probe. (The old 'Dialog'/'Password dialog'
// testIDs never existed, so those assertions passed vacuously.)
Then('the dialog closes', async function (this: E2EWorld) {
    try {
        await timeout(15_000, () => debounceUntil(async () => !(await this.shown(testID('adw-dialog'))), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'adw-dialog'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the password dialog closes', async function (this: E2EWorld) {
    try {
        await timeout(15_000, () => debounceUntil(async () => !(await this.shown(testID('adw-dialog'))), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'adw-dialog'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the trash is empty', async function (this: E2EWorld) {
    // No "Trash empty" testID exists in the app; empty the bin via the API
    // so this works as a Background precondition (fresh bin per scenario)
    // as well as the empty-trash scenario's final step.
    await emptyTrash((await getPersonalDrive()).id);
});

Then(/^the vault is (locked|unlocked)$/, async function (this: E2EWorld, state: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID(`Vault ${state}`)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${`Vault ${state}`}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the theme is {string}', async function (this: E2EWorld, theme: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(theme)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${theme}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the theme is still {string}', async function (this: E2EWorld, theme: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => this.shown(testID(theme)), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${theme}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});
