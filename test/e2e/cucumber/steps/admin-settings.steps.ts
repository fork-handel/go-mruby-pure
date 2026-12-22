import {Given, Then, When} from '@cucumber/cucumber';

import {debounceUntil, testID, timeout, type E2EWorld} from '../test_interface';
import {
    addGroupMember,
    clearFonts,
    createGroup,
    createSpace,
    createUser,
    deleteGroup,
    deleteSpace,
    deleteUser,
    generatedFontPath,
    getGroup,
    getUser,
    groupExists,
    setUserRole,
    uploadFont,
} from '../support';

Given('the font {string} is uploaded to the server', async function (font: string) {
    try {
        // The server names each upload anew, so a copy left by an earlier scenario (e.g. one
        // uploaded through the UI) would stay listed after this one is deleted: start clean.
        await clearFonts();
        await uploadFont(font);
    } catch (error) {
        throw new Error(`uploadFont(${font}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Given('no fonts are uploaded to the server', async function () {
    try {
        await clearFonts();
    } catch (error) {
        throw new Error(`clearFonts failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

When('I upload the font {string}', async function (this: E2EWorld, font: string) {
    const filePath = generatedFontPath(font);
    try {
        await this.upload(testID('Upload font'), filePath);
    } catch (error) {
        throw new Error(
            `this.upload(testID("${'Upload font'}"), "${filePath}") failed: ${error instanceof Error ? error.message : String(error)}`,
            {cause: error},
        );
    }
});

Then('the server has no uploaded fonts', async function (this: E2EWorld) {
    try {
        await timeout(15_000, () => debounceUntil(async () => await this.shown(testID('No fonts uploaded yet.')), 500));
    } catch (error) {
        throw new Error(
            `this.shown(testID("${'No fonts uploaded yet.'}")) failed: ${error instanceof Error ? error.message : String(error)}`,
            {
                cause: error,
            },
        );
    }
});

Then('the server has no group named {string}', async function (name: string) {
    try {
        await timeout(15_000, () => debounceUntil(async () => !(await groupExists(name)), 500));
    } catch (error) {
        throw new Error(`groupExists(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Given('no group named {string} exists', async function (name: string) {
    try {
        await deleteGroup(name);
    } catch (error) {
        throw new Error(`deleteGroup(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Given('the group {string} exists', async function (name: string) {
    try {
        await createGroup(name);
    } catch (error) {
        throw new Error(`createGroup(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

When('I create a group named {string}', async function (this: E2EWorld, name: string) {
    await this.click(testID('New group'));
    await this.fill(testID('Group name'), name);
    await this.click(testID('Create'));
});

Given('no project space named {string} exists', async function (name: string) {
    try {
        await deleteSpace(name);
    } catch (error) {
        throw new Error(`deleteSpace(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Given('the project space {string} exists', async function (name: string) {
    try {
        await createSpace(name);
    } catch (error) {
        throw new Error(`createSpace(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Given('no user named {string} exists', async function (name: string) {
    if (name === 'admin') return;
    try {
        await deleteUser(name);
    } catch (error) {
        throw new Error(`deleteUser(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Given('the user {string} exists', async function (name: string) {
    if (name === 'admin') return;
    try {
        await getUser(name);
        return;
    } catch {
        // Not there yet: create below.
    }
    try {
        await createUser(name);
    } catch (error) {
        throw new Error(`createUser(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Given('the user {string} has the {string} role', async function (name: string, role: string) {
    try {
        await setUserRole(name, role);
    } catch (error) {
        throw new Error(
            `setUserRole(${name}, "${role}") failed: ${error instanceof Error ? error.message : String(error)}`,
            {cause: error},
        );
    }
});

Given('the user {string} is a member of {string}', async function (user: string, group: string) {
    try {
        await addGroupMember((await getGroup(group)).id, (await getUser(user)).id);
    } catch (error) {
        throw new Error(
            `addGroupMember(${group}, ${user}) failed: ${error instanceof Error ? error.message : String(error)}`,
            {cause: error},
        );
    }
});

When('I create a user', async function (this: E2EWorld) {
    await this.click(testID('New user'));
});

When('I try to create a user with username {string}', async function (this: E2EWorld, username: string) {
    await this.click(testID('New user'));
    await this.fill(testID('username'), username);
});

When('display name {string}', async function (this: E2EWorld, value: string) {
    await this.fill(testID('display name'), value);
});

When('email {string}', async function (this: E2EWorld, value: string) {
    await this.fill(testID('email'), value);
});

When('password {string}', async function (this: E2EWorld, value: string) {
    await this.fill(testID('password'), value);
});
