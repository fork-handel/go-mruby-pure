import {Given, Then} from '@cucumber/cucumber';

import {debounceUntil, timeout} from '../test_interface';
import {getFileContent, getPersonalDrive, isFileLocked, setFileContent} from '../support';

Given('the file {string} contains {string}', async function (name: string, content: string) {
    try {
        await setFileContent((await getPersonalDrive()).id, name, content);
    } catch (error) {
        throw new Error(`setFileContent(${name}) failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Then('the file {string} on the server contains {string}', async function (name: string, content: string) {
    try {
        const driveId = (await getPersonalDrive()).id;
        await timeout(15_000, () => debounceUntil(async () => (await getFileContent(driveId, name)) === content, 500));
    } catch (error) {
        throw new Error(
            `getFileContent(${name}) is not "${content}": ${error instanceof Error ? error.message : String(error)}`,
            {cause: error},
        );
    }
});

Then('the file {string} is locked on the server', async function (name: string) {
    try {
        const driveId = (await getPersonalDrive()).id;
        await timeout(15_000, () => debounceUntil(async () => isFileLocked(driveId, name), 500));
    } catch (error) {
        throw new Error(`isFileLocked(${name}) is false: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});

Then('the file {string} is not locked on the server', async function (name: string) {
    try {
        const driveId = (await getPersonalDrive()).id;
        await timeout(15_000, () => debounceUntil(async () => !(await isFileLocked(driveId, name)), 500));
    } catch (error) {
        throw new Error(`isFileLocked(${name}) is true: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
});
