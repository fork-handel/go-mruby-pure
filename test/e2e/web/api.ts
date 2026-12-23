import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

import {After, AfterAll, Before, BeforeAll, World, setDefaultTimeout, setWorldConstructor} from '@cucumber/cucumber';

import {testID, type Target} from '../cucumber/test_interface';

setDefaultTimeout(120_000);

const devtools = new Client({name: 'plaat-e2e', version: '1.0.0'});
const transport = new StdioClientTransport({
    command: 'npx',
    args: ['-y', 'chrome-devtools-mcp@latest', `--browserUrl=${process.env.E2E_CDP_URL ?? 'http://127.0.0.1:9222'}`],
    stderr: 'ignore',
});

let appPageId = 1;

export async function callDevtoolsMcp(tool_name: string, params: Record<string, unknown> = {}) {
    let result: any;
    try {
        result = await devtools.callTool({name: tool_name, arguments: params});
    } catch (error) {
        throw new Error(`${tool_name} failed: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        });
    }
    const content = result.content ?? [];
    const text = content
        .filter((item: any) => item.type === 'text')
        .map((item: any) => item.text)
        .join('\n');
    if (result.isError) throw new Error(`${tool_name} failed: ${text.replace(/^Error:\s*/, '') || 'unknown error'}`);
    return text;
}

// Expo/LogBox overlay texts: these appear in the accessibility snapshot as
// text, never as data-testid attributes, so shown() cannot detect them.
// Checked against the snapshot fetchUID already takes; on a hit the page
// is reloaded once and resolution continues on the fresh page.
const OVERLAY_TEXTS = [
    'Copy error',
    'Reload application',
    'Uncaught Error',
    'Console Error',
    'Resolution Error',
    'Build Error',
    'Server Error',
    'Unable to resolve module',
    'could not be resolved because none of these files exist',
    "Failed to execute 'removeChild' on 'Node",
];

/**
 * Fetch the snapshot uid for a human test id target on one specific
 * page. No searching other pages: acquiring a different page is the
 * caller's explicit job (`getTab`).
 *
 * TestID only (the suite's spec): the snapshot carries accessible
 * names, not `data-testid`s, so resolve by taking the snapshot's
 * uids and reading each element's `data-testid` via
 * `evaluate_script` args. Never match on accessible name/label --
 * that masked elements whose real testID differed from their label.
 */
async function fetchUID(pageId: number, target: Target): Promise<string> {
    const id = target.toString();
    // Poll until the element appears (up to 15s, like shown()): screens
    // mount asynchronously after navigation/dialog close, so a single
    // snapshot races the remount and misses elements that are about to exist.
    const deadline = Date.now() + 15_000;
    let lastError: unknown;
    let snapshotSucceeded = false;
    let overlayReloaded = false;
    for (;;) {
        try {
            const snapshot = await callDevtoolsMcp('take_snapshot', {pageId});
            snapshotSucceeded = true;
            if (!overlayReloaded && OVERLAY_TEXTS.some((t) => snapshot.includes(t))) {
                overlayReloaded = true;
                try {
                    await callDevtoolsMcp('navigate_page', {pageId, type: 'reload'});
                } catch {}
                continue;
            }
            const uids = [...snapshot.matchAll(/uid=(\S+)/g)].map((match) => match[1]);
            const result = await callDevtoolsMcp('evaluate_script', {
                pageId,
                function: `(...els) => els.map((el) => {
                    if (!el || !el.getAttribute) return null;
                    const testid = el.getAttribute('data-testid');
                    if (!testid) return null;
                    const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
                    if (!r || !r.width || !r.height) return {id: testid, ok: false};
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return {id: testid, ok: false};
                    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
                    return {id: testid, ok: top === el || (top !== null && el.contains(top))};
                })`,
                args: uids,
            });
            const match = result.match(/```json\n([\s\S]*?)\n```/);
            const entries: unknown = match ? JSON.parse(match[1]) : null;
            if (Array.isArray(entries)) {
                // Duplicate testIDs exist (e.g. row quick-action vs context-menu
                // item, both labelled by action). Prefer the match that is
                // actually hit-testable at its centre; fall back to first match.
                let first = -1;
                for (let i = 0; i < entries.length; i++) {
                    const entry = entries[i] as {id?: string; ok?: boolean} | null;
                    if (entry && entry.id === id) {
                        if (entry.ok) return uids[i];
                        if (first === -1) first = i;
                    }
                }
                if (first !== -1) return uids[first];
            }
            // Same for the IDP sign-in page: no data-testids, so match the
            // snapshot's accessible name.
            for (const line of snapshot.split('\n')) {
                const entry = line.match(/^\s*uid=(\S+)\s+\S+\s+"([^"]*)"/);
                if (entry && entry[2] === id) return entry[1];
            }
        } catch (error) {
            lastError = error;
        }
        if (Date.now() >= deadline) break;
        await new Promise((resolve) => setTimeout(resolve, 250));
    }
    if (!snapshotSucceeded && lastError) {
        throw new Error(
            `fetchUID(${JSON.stringify(id)}, page ${pageId}) failed: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
            {
                cause: lastError,
            },
        );
    }
    throw new Error(`test id "${id}" not found on page ${pageId}`);
}

/** The page commands for one page id — the single implementation behind both
 *  the main page (`this.*`) and secondary tabs (`getTab(name).*`). */
function pageCommands(pageId: number, label: string) {
    const cmd = (tool_name: string, options: Record<string, unknown> = {}) =>
        callDevtoolsMcp(tool_name, {pageId, ...options});
    const fail = (call: string, error: unknown) =>
        new Error(`${label}.${call} failed: ${error instanceof Error ? error.message : String(error)}`, {cause: error});
    const commands = {
        async shown(target: Target) {
            try {
                // Exact data-testid first. Pages we don't own (the IDP sign-in
                // form) have none, so fall back to a DOM match on the visible
                // label/text.
                const id = target.toString();
                const result = await cmd('evaluate_script', {
                    function: `() => {
                        const id = ${JSON.stringify(id)};
                        return !!document.querySelector('[data-testid="' + CSS.escape(id) + '"]') ||
                            [...document.querySelectorAll('input, textarea, button, a, [role="button"]')].some((el) =>
                                el.getAttribute('placeholder') === id ||
                                el.getAttribute('aria-label') === id ||
                                (el.textContent || '').trim() === id);
                    }`,
                });
                const match = result.match(/```json\n([\s\S]*?)\n```/);
                return match ? JSON.parse(match[1]) === true : result.includes('true');
            } catch (error) {
                throw fail(`shown(${JSON.stringify(target.toString())})`, error);
            }
        },
        async getTab(name: string) {
            let pages: string;
            try {
                pages = await callDevtoolsMcp('list_pages');
            } catch (error) {
                throw fail(`getTab(${JSON.stringify(name)})`, error);
            }
            for (const match of pages.matchAll(/^(\d+): (.*)$/gm)) {
                if (match[2].includes(name)) {
                    return pageCommands(Number(match[1]), `getTab(${JSON.stringify(name)})`);
                }
            }
            return undefined;
        },
        async click(target: Target) {
            try {
                await cmd('click', {uid: await fetchUID(pageId, target)});
            } catch (error) {
                throw fail(`click(${JSON.stringify(target.toString())})`, error);
            }
        },
        async doubleClick(target: Target) {
            try {
                await cmd('click', {uid: await fetchUID(pageId, target), dblClick: true});
            } catch (error) {
                throw fail(`doubleClick(${JSON.stringify(target.toString())})`, error);
            }
        },
        async tap(target: Target) {
            await commands.click(target);
        },
        async fill(target: Target, text: string) {
            try {
                const uid = await fetchUID(pageId, target);
                // Pre-filled inputs (edit forms): MCP fill inserts at the
                // cursor instead of replacing. Select existing text and
                // delete it first (a bare select is undone by fill's click).
                await cmd('evaluate_script', {
                    function: `(el) => { const input = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') ? el : (el && el.querySelector ? el.querySelector('input, textarea') : null); if (input) { input.focus(); input.select(); } }`,
                    args: [uid],
                });
                await cmd('press_key', {key: 'Backspace'});
                await cmd('fill', {uid, value: text});
            } catch (error) {
                throw fail(`fill(${JSON.stringify(target.toString())}, ${JSON.stringify(text)})`, error);
            }
        },
        async press(key: string) {
            try {
                await cmd('press_key', {key});
            } catch (error) {
                throw fail(`press(${JSON.stringify(key)})`, error);
            }
        },
        async reload() {
            try {
                await cmd('navigate_page', {type: 'reload'});
            } catch (error) {
                throw fail('reload()', error);
            }
        },
        async navigate(path: string) {
            try {
                await cmd('navigate_page', {type: 'url', url: `https://opencloud.localhost${path}`});
            } catch (error) {
                throw fail(`navigate(${JSON.stringify(path)})`, error);
            }
        },
        async closeTab() {
            try {
                await cmd('close_page', {});
            } catch (error) {
                throw fail('closeTab()', error);
            }
        },
        async upload(target: Target, filePath: string) {
            try {
                await cmd('upload_file', {uid: await fetchUID(pageId, target), filePaths: [filePath]});
            } catch (error) {
                throw fail(`upload(${JSON.stringify(target.toString())}, ${JSON.stringify(filePath)})`, error);
            }
        },
    };
    return commands;
}

class WebWorld extends World {
    constructor(options: any) {
        super(options);
    }

    async callDevtoolsMcp(tool_name: string, options: Record<string, unknown> = {}) {
        return callDevtoolsMcp(tool_name, {pageId: appPageId, ...options});
    }

    async shown(target: Target) {
        return pageCommands(appPageId, 'this').shown(target);
    }

    async getTab(name: string) {
        return pageCommands(appPageId, 'this').getTab(name);
    }

    async click(target: Target) {
        return pageCommands(appPageId, 'this').click(target);
    }

    async doubleClick(target: Target) {
        return pageCommands(appPageId, 'this').doubleClick(target);
    }

    async tap(target: Target) {
        return pageCommands(appPageId, 'this').tap(target);
    }

    async fill(target: Target, text: string) {
        return pageCommands(appPageId, 'this').fill(target, text);
    }

    async press(key: string) {
        return pageCommands(appPageId, 'this').press(key);
    }

    async reload() {
        return pageCommands(appPageId, 'this').reload();
    }

    async navigate(path: string) {
        return pageCommands(appPageId, 'this').navigate(path);
    }

    async closeTab() {
        return pageCommands(appPageId, 'this').closeTab();
    }

    async upload(target: Target, filePath: string) {
        return pageCommands(appPageId, 'this').upload(target, filePath);
    }
}

setWorldConstructor(WebWorld);

BeforeAll(async () => {
    await devtools.connect(transport);
    const pages = await callDevtoolsMcp('list_pages');
    appPageId = Number(pages.match(/^(\d+):.*\[selected\]/m)?.[1] ?? pages.match(/^(\d+):/m)?.[1] ?? 1);
});

AfterAll(async () => {
    await devtools.close();
});

// Features carry their device size as a tag: @tablet for the wide layout (sidebar open),
// @phone for the phone layout (sidebar collapsed behind "Show sidebar"). Web runs both: a
// @phone scenario gets an iPhone-sized viewport, cleared again afterwards. Mobile picks
// the size with the device instead (cucumber profile `default` = @tablet, `phone` = @phone).
Before({tags: '@phone'}, async () => {
    await callDevtoolsMcp('emulate', {pageId: appPageId, viewport: '390x844x3,mobile,touch'});
});

After({tags: '@phone'}, async () => {
    await callDevtoolsMcp('emulate', {pageId: appPageId});
});

// The browser page lives across scenarios, so a popover or dialog the previous scenario left
// open is still there, and there's no other way to dismiss it: close it first. With the
// app-switcher popover open, clicking its button times out as "not interactive". (Before the
// scenario, never on error.) Web only: mobile has no use for it, and on Android Escape is
// Back, which closes the app when nothing is open.
Before(async function (this: WebWorld) {
    try {
        await this.press('Escape');
    } catch {}
    try {
        if (await this.shown(testID('Cancel'))) {
            // Escape doesn't reach dialogs while a TextInput is focused
            // (react-native-web stops keydown propagation), so click Cancel.
            await this.click(testID('Cancel'));
        }
    } catch {}
    try {
        if (await this.shown(testID('Close'))) {
            // AdwDialog header close button (e.g. leftover picker route).
            await this.click(testID('Close'));
        }
    } catch {}
});
