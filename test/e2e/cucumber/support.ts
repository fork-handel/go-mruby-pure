import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import opentype from 'opentype.js';

const {Font, Glyph, Path} = opentype;

// Configured once: base URL + auth for all server calls below.
const server = {
    baseUrl: 'http://127.0.0.1:18001',
    headers: {Authorization: `Basic ${Buffer.from('admin:admin').toString('base64')}`},
    get(path: string) {
        return fetch(`${server.baseUrl}${path}`, {headers: server.headers});
    },
    post(path: string, body: BodyInit, headers: Record<string, string> = {}) {
        return fetch(`${server.baseUrl}${path}`, {method: 'POST', headers: {...server.headers, ...headers}, body});
    },
    delete(path: string, headers: Record<string, string> = {}) {
        return fetch(`${server.baseUrl}${path}`, {method: 'DELETE', headers: {...server.headers, ...headers}});
    },
    put(path: string, body: BodyInit, headers: Record<string, string> = {}) {
        return fetch(`${server.baseUrl}${path}`, {method: 'PUT', headers: {...server.headers, ...headers}, body});
    },
    mkcol(path: string) {
        return fetch(`${server.baseUrl}${path}`, {method: 'MKCOL', headers: server.headers});
    },
    propfind(path: string, depth: '0' | '1') {
        return fetch(`${server.baseUrl}${path}`, {method: 'PROPFIND', headers: {...server.headers, Depth: depth}});
    },
};

function generateFont(font: string): ArrayBuffer {
    return new Font({
        familyName: font,
        styleName: 'Regular',
        unitsPerEm: 1000,
        ascender: 800,
        descender: -200,
        glyphs: [new Glyph({name: '.notdef', advanceWidth: 650, path: new Path()})],
    }).toArrayBuffer();
}

/** Write the generated font to a local file the browser can upload. */
export function generatedFontPath(font: string): string {
    const dir = path.join(os.tmpdir(), 'plaat-e2e-fonts');
    fs.mkdirSync(dir, {recursive: true});
    const filePath = path.join(dir, `${font.replace(/\s/g, '')}-Regular.ttf`);
    fs.writeFileSync(filePath, Buffer.from(generateFont(font)));
    return filePath;
}

/** Copy a repo fixture into tmpdir: upload_file only accepts paths within
 *  its configured workspace roots (tmpdir is accepted, the repo tree is not). */
export function fixturePath(fixture: string): string {
    const dir = path.join(os.tmpdir(), 'plaat-e2e-fixtures');
    fs.mkdirSync(dir, {recursive: true});
    const filePath = path.join(dir, fixture);
    fs.copyFileSync(path.join(__dirname, 'fixtures', fixture), filePath);
    return filePath;
}

export async function uploadFont(font: string) {
    const file = `${font.replace(/\s/g, '')}-Regular.ttf`;
    const form = new FormData();
    form.append('font', new Blob([generateFont(font)]), file);
    const res = await server.post('/collaboration/fonts/manage/', form);
    if (!res.ok) throw new Error(`uploadFont(${font}) failed: ${res.status}`);
}

export async function clearFonts() {
    const res = await server.get('/collaboration/fonts/');
    if (!res.ok) throw new Error(`clearFonts: list failed: ${res.status}`);
    const {fonts} = (await res.json()) as {fonts: {file: string}[]};
    for (const font of fonts) {
        const del = await server.delete(`/collaboration/fonts/manage/${encodeURIComponent(font.file)}`);
        if (!del.ok) throw new Error(`clearFonts: delete ${font.file} failed: ${del.status}`);
    }
}

export async function createGroup(name: string) {
    const res = await server.post('/graph/v1.0/groups', JSON.stringify({displayName: name}), {
        'Content-Type': 'application/json',
    });
    if (!res.ok) throw new Error(`createGroup(${name}) failed: ${res.status} ${await res.text()}`);
}

export async function createSpace(name: string) {
    const res = await server.post('/graph/v1.0/drives', JSON.stringify({name}), {
        'Content-Type': 'application/json',
    });
    if (!res.ok) throw new Error(`createSpace(${name}) failed: ${res.status} ${await res.text()}`);
}

async function findSpaces(name: string) {
    const res = await server.get('/graph/v1.0/drives?$top=200');
    if (!res.ok) throw new Error(`findSpaces(${name}) failed: ${res.status} ${await res.text()}`);
    const {value} = (await res.json()) as {value: {id: string; name: string; driveType?: string}[]};
    // The server allows duplicate space names, so match every drive
    // with this exact name (project spaces only).
    return value.filter((d) => d.name === name && d.driveType === 'project');
}

/** Delete every space with this name (duplicates included): disable first, then purge (the server refuses to purge an enabled space). */
export async function deleteSpace(name: string) {
    for (const space of await findSpaces(name)) {
        const url = `/graph/v1.0/drives/${encodeURIComponent(space.id)}`;
        await server.delete(url);
        const res = await server.delete(url, {Purge: 'T'});
        if (!res.ok) throw new Error(`deleteSpace(${name}) failed: ${res.status} ${await res.text()}`);
    }
}

export async function createUser(name: string) {
    const res = await server.post(
        '/graph/v1.0/users',
        JSON.stringify({
            onPremisesSamAccountName: name,
            displayName: name,
            mail: `${name}@example.org`,
            passwordProfile: {password: 'e2e-password'},
        }),
        {'Content-Type': 'application/json'},
    );
    if (!res.ok) throw new Error(`createUser(${name}) failed: ${res.status} ${await res.text()}`);
}

export async function deleteUser(name: string) {
    const res = await server.get(`/graph/v1.0/users?$search=${encodeURIComponent(`"${name}"`)}`);
    if (!res.ok) throw new Error(`deleteUser(${name}): list failed: ${res.status} ${await res.text()}`);
    const {value} = (await res.json()) as {value: {id: string; onPremisesSamAccountName: string}[]};
    for (const user of value.filter((u) => u.onPremisesSamAccountName === name)) {
        const del = await server.delete(`/graph/v1.0/users/${encodeURIComponent(user.id)}`);
        if (!del.ok) throw new Error(`deleteUser(${name}) failed: ${del.status} ${await del.text()}`);
    }
}

export async function addGroupMember(groupId: string, userId: string) {
    const res = await server.post(
        `/graph/v1.0/groups/${encodeURIComponent(groupId)}/members/$ref`,
        JSON.stringify({'@odata.id': `${server.baseUrl}/graph/v1.0/users/${encodeURIComponent(userId)}`}),
        {'Content-Type': 'application/json'},
    );
    if (!res.ok) throw new Error(`addGroupMember(${groupId}, ${userId}) failed: ${res.status} ${await res.text()}`);
}

export async function createFile(driveId: string, name: string) {
    const res = await server.put(`/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`, '');
    if (res.status !== 201 && res.status !== 204) {
        throw new Error(`createFile(${driveId}, ${name}) failed: ${res.status} ${await res.text()}`);
    }
}

/** The file at `name` with `content`, created or replaced. */
export async function setFileContent(driveId: string, name: string, content: string) {
    const res = await server.put(`/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`, content);
    if (res.status !== 201 && res.status !== 204) {
        throw new Error(`setFileContent(${driveId}, ${name}) failed: ${res.status} ${await res.text()}`);
    }
}

export async function getFileContent(driveId: string, name: string) {
    const res = await server.get(`/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`);
    if (!res.ok) throw new Error(`getFileContent(${driveId}, ${name}) failed: ${res.status} ${await res.text()}`);
    return res.text();
}

/** Whether the file holds a WebDAV lock, which is what a WOPI app's Lock is on the server. */
export async function isFileLocked(driveId: string, name: string) {
    const res = await fetch(`${server.baseUrl}/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`, {
        method: 'PROPFIND',
        headers: {...server.headers, Depth: '0', 'Content-Type': 'application/xml'},
        body: '<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:lockdiscovery/></d:prop></d:propfind>',
    });
    if (res.status !== 207)
        throw new Error(`isFileLocked(${driveId}, ${name}) failed: ${res.status} ${await res.text()}`);
    return /<(\w+:)?activelock[ >]/i.test(await res.text());
}

export async function createFolder(driveId: string, name: string) {
    const res = await server.mkcol(`/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`);
    if (res.status !== 201) {
        throw new Error(`createFolder(${driveId}, ${name}) failed: ${res.status} ${await res.text()}`);
    }
}

/**
 * An empty folder named `name`, created if missing. An existing one keeps its identity and
 * only loses its contents: deleting and re-creating it makes the open file list drop the row
 * and add it back a moment later, which closes a menu a step has just opened on that row.
 */
export async function resetFolder(driveId: string, name: string) {
    const folder = `/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`;
    const created = await server.mkcol(folder);
    if (created.status === 201) return;
    if (created.status !== 405) {
        throw new Error(`resetFolder(${driveId}, ${name}) failed: ${created.status} ${await created.text()}`);
    }
    const listing = await server.propfind(`${folder}/`, '1');
    if (listing.status !== 207) {
        throw new Error(`resetFolder(${driveId}, ${name}) listing failed: ${listing.status} ${await listing.text()}`);
    }
    const hrefs = [...(await listing.text()).matchAll(/<d:href>([^<]+)<\/d:href>/gi)].map((m) => m[1]);
    // The first entry is the folder itself.
    for (const href of hrefs.slice(1)) {
        const res = await server.delete(href);
        if (res.status !== 204 && res.status !== 404) {
            throw new Error(`resetFolder(${driveId}, ${name}) delete ${href} failed: ${res.status}`);
        }
    }
}

export async function createShortcut(driveId: string, name: string, url: string) {
    const res = await server.put(
        `/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`,
        `[InternetShortcut]\nURL=${url}\n`,
        {'Content-Type': 'application/internet-shortcut'},
    );
    if (res.status !== 201 && res.status !== 204) {
        throw new Error(`createShortcut(${driveId}, ${name}) failed: ${res.status} ${await res.text()}`);
    }
}

export async function getPersonalDrive() {
    const res = await server.get('/graph/v1.0/drives');
    if (!res.ok) throw new Error(`getPersonalDrive failed: ${res.status} ${await res.text()}`);
    const {value} = (await res.json()) as {value: {id: string; driveType: string}[]};
    const drive = value.find((d) => d.driveType === 'personal');
    if (!drive) throw new Error('getPersonalDrive: no personal drive found');
    return drive;
}

export async function getUser(name: string) {
    const res = await server.get(`/graph/v1.0/users?$search=${encodeURIComponent(`"${name}"`)}`);
    if (!res.ok) throw new Error(`getUser(${name}) failed: ${res.status} ${await res.text()}`);
    const {value} = (await res.json()) as {value: {id: string; onPremisesSamAccountName: string}[]};
    const user = value.find((u) => u.onPremisesSamAccountName === name);
    if (!user) throw new Error(`getUser: user "${name}" not found`);
    return user;
}

/**
 * Reset a user's app role to `roleDisplayName` (e.g. "User") via the API.
 * Scenarios that assign a role through the UI need a known starting role: a
 * previous run may already have assigned the target role (delete + re-create
 * resurrects the same user with its assignments intact), and re-selecting the
 * same role in the edit panel is not a change, so Save stays disabled.
 * Posting a new assignment replaces the existing one for the app.
 */
export async function setUserRole(name: string, roleDisplayName: string) {
    const user = await getUser(name);
    const res = await server.get('/graph/v1.0/applications?$expand=appRoles');
    if (!res.ok) throw new Error(`setUserRole(${name}): applications failed: ${res.status} ${await res.text()}`);
    const {value} = (await res.json()) as {
        value: {id: string; appRoles?: {id: string; displayName: string}[]}[];
    };
    for (const app of value) {
        const role = (app.appRoles ?? []).find((r) => r.displayName === roleDisplayName);
        if (!role) continue;
        const assign = await server.post(
            `/graph/v1.0/users/${encodeURIComponent(user.id)}/appRoleAssignments`,
            JSON.stringify({appRoleId: role.id, resourceId: app.id, principalId: user.id}),
            {'Content-Type': 'application/json'},
        );
        if (!assign.ok) {
            throw new Error(
                `setUserRole(${name}, "${roleDisplayName}") failed: ${assign.status} ${await assign.text()}`,
            );
        }
        return;
    }
    throw new Error(`setUserRole(${name}): role "${roleDisplayName}" not found`);
}

async function findGroups(name: string) {
    const res = await server.get(`/graph/v1.0/groups?$search=${encodeURIComponent(`"${name}"`)}`);
    if (!res.ok) throw new Error(`findGroups(${name}) failed: ${res.status} ${await res.text()}`);
    const {value} = (await res.json()) as {value: {id: string; displayName: string}[]};
    return value.filter((g) => g.displayName === name);
}

export async function getGroup(name: string) {
    const [group] = await findGroups(name);
    if (!group) throw new Error(`getGroup: group "${name}" not found`);
    return group;
}

export async function deleteGroup(name: string) {
    for (const group of await findGroups(name)) {
        const res = await server.delete(`/graph/v1.0/groups/${encodeURIComponent(group.id)}`);
        if (!res.ok) throw new Error(`deleteGroup(${name}) failed: ${res.status} ${await res.text()}`);
    }
}

export async function groupExists(name: string) {
    return (await findGroups(name)).length > 0;
}

/** DAV DELETE (to trash) if present; 404 is fine. */
export async function deleteFile(driveId: string, name: string) {
    const res = await server.delete(`/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`);
    if (res.status !== 204 && res.status !== 404) {
        throw new Error(`deleteFile(${driveId}, ${name}) failed: ${res.status} ${await res.text()}`);
    }
}

export async function trash(driveId: string, name: string) {
    const res = await server.delete(`/dav/spaces/${encodeURIComponent(driveId)}/${encodeURIComponent(name)}`);
    if (res.status !== 204) {
        throw new Error(`trash(${driveId}, ${name}) failed: ${res.status} ${await res.text()}`);
    }
}

export async function emptyTrash(driveId: string) {
    const res = await server.delete(`/dav/spaces/trash-bin/${encodeURIComponent(driveId)}`);
    if (res.status !== 204 && res.status !== 200) {
        throw new Error(`emptyTrash(${driveId}) failed: ${res.status} ${await res.text()}`);
    }
}

export async function shareWithMe(name: string, _options?: {synced?: boolean}): Promise<void> {
    throw new Error(`shareWithMe(${name}) is not implemented`);
}

export async function setVaultLocked(locked: boolean): Promise<void> {
    throw new Error(`setVaultLocked(${locked}) is not implemented`);
}
