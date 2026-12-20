import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

import {BeforeAll, World, setDefaultTimeout, setWorldConstructor} from '@cucumber/cucumber';

import type {Target, Ui} from './test_interface';

setDefaultTimeout(120_000);

export interface MobileConfig {
    /** agent-device platform name, passed to every MCP tool call. */
    platform: 'android' | 'ios';
    /** simulator.nix flake target providing the agent-device MCP server. */
    flakeTarget: '#android' | '#ios';
    /** App bundle id / package name, opened in BeforeAll. */
    bundleId: string;
    /** Env var overriding the boot device, and its default. */
    deviceEnv: string;
    defaultDevice: string;
    /** Path to the built app from the platform build.sh output. */
    appPath(buildType: string): string;
    /** Device setup after boot and before install (certificates, browser flags). */
    prepareDevice?(): Promise<void>;
    /**
     * Choose `filePath` in the system file picker the app just opened. `call` runs an
     * agent-device MCP tool in the test session.
     */
    pickFile?(
        filePath: string,
        call: (tool: string, params?: Record<string, unknown>) => Promise<string>,
    ): Promise<void>;
}

const SESSION = 'plaat-e2e';

let client: Client;
let transport: StdioClientTransport;
let config: MobileConfig;

/**
 * Call one agent-device MCP tool (tools are named after the CLI commands:
 * `press`, `fill`, `is`, `keyboard`, …). Returns the text content;
 * tool failures throw with the daemon's message, mirroring web's
 * `callDevtoolsMcp`.
 */
export async function callAgentDeviceMcp(tool: string, params: Record<string, unknown> = {}) {
    let result: any;
    // The MCP SDK cancels any request after 60s by default, which cut `boot`
    // (timeoutMs 300_000) short with "request canceled". Give the request at
    // least the tool's own timeout, plus slack for the daemon to answer.
    const timeoutMs = typeof params.timeoutMs === 'number' ? params.timeoutMs : 0;
    try {
        result = await client.callTool({name: tool, arguments: params}, undefined, {
            timeout: Math.max(60_000, timeoutMs + 30_000),
        });
    } catch (error) {
        throw new Error(`${tool} failed: ${error instanceof Error ? error.message : String(error)}`, {cause: error});
    }
    const text = (result.content ?? [])
        .filter((item: any) => item.type === 'text')
        .map((item: any) => item.text)
        .join('\n');
    if (result.isError) throw new Error(`${tool} failed: ${text.replace(/^Error:\s*/, '') || 'unknown error'}`);
    return text;
}

function errorText(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/** Selector string for an exact label/id match, e.g. `label="Server URL"`. */
function selectorFor(kind: 'label' | 'id', target: Target): string {
    const value = target.toString().replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    return `${kind}="${value}"`;
}

/**
 * The selector for a step target. The app matches the testID only (see withTarget).
 * A browser tab (`getTab`) shows the server's pages: Android Chrome's accessibility tree
 * carries no `data-testid` (web's fetchUID matches on it), so there the target falls back
 * to the field's label, which the login page names the same.
 */
function targetSelector(browser: boolean, target: Target): string {
    const id = selectorFor('id', target);
    return browser ? `${id} || ${selectorFor('label', target)}` : id;
}

/**
 * Run `call` with an exact id (testID) match only — the suite's spec
 * is testID-only: steps use human-readable test ids ("Server URL",
 * "Sign in") and the app's testIDs must be those same strings.
 * Never match on label: that masked elements whose real testID
 * differed from their label. Mirrors web's `fetchUID`.
 */
/**
 * Bring an off-screen target into view, as web's click does by itself. Android leaves rows
 * below a scroll area's edge out of the accessibility tree (e.g. the Details panel's
 * Activities row on a tablet), and agent-device's own `scroll` moves the screen's main list,
 * not a nested one. So swipe up inside each scroll area in turn until the target can be hit
 * (`selector` asks for that), which also clears a field that sits under a floating bar.
 * Only areas that report content hidden below are swiped, so the screen-wide containers
 * don't eat the time. Covered ones are skipped too: a swipe on the file list under an open
 * menu closes the menu, whose own scroll area is the one holding the item. Positions are read before any
 * swipe: refs go stale when content moves, containers don't.
 */
async function scrollIntoView(selector: string, base: Record<string, unknown>): Promise<boolean> {
    const listed = await callAgentDeviceMcp('find', {
        ...base,
        query: 'scroll-area',
        locator: 'role',
        action: 'list',
    }).catch(() => '');
    const rects: {x: number; y: number; width: number; height: number}[] = [];
    for (const ref of listed.match(/@e\d+(?:-s\d+)?/g) ?? []) {
        const attrs = await callAgentDeviceMcp('get', {...base, ref, format: 'attrs'}).catch(() => '');
        if (/"hittable":\s*false/.test(attrs) || !/"hiddenContentBelow":\s*true/.test(attrs)) continue;
        const rect = /"rect":\s*(\{[^}]*\})/.exec(attrs)?.[1];
        if (rect) rects.push(JSON.parse(rect));
    }
    for (const r of rects) {
        const x = r.x + r.width / 2;
        for (let i = 0; i < 4; i++) {
            const settled = await callAgentDeviceMcp('swipe', {
                ...base,
                from: {x, y: r.y + r.height * 0.8},
                to: {x, y: r.y + r.height * 0.2},
                settle: true,
            }).catch(() => '');
            // The settle diff ("+17 -1") counts nodes that came and went; none means this area
            // is at its end (or doesn't scroll), so try the next one.
            if (!/[+-][1-9]/.test(settled)) break;
            const shown = await callAgentDeviceMcp('is', {...base, predicate: 'exists', selector}).then(
                (text) => !/\bfalse\b/i.test(text),
                () => false,
            );
            if (shown) return true;
        }
    }
    return false;
}

async function withTarget<T>(
    label: string,
    call: (selector: Record<string, unknown>) => Promise<T>,
    target: Target,
    browser: boolean,
    base: Record<string, unknown>,
): Promise<T> {
    const selector = targetSelector(browser, target);
    // Wait for the target first (up to 15s, like web's fetchUID): screens mount and lists
    // refresh asynchronously, e.g. a row for a file the step just created through the API.
    // A target that never shows is reported by `call` below, with agent-device's own error.
    await callAgentDeviceMcp('wait', {...base, selector, timeoutMs: 15_000}).catch(() => undefined);
    // Duplicate testIDs exist (a context-menu item and a toolbar button both named after the
    // action). Like web's fetchUID, act on the one that can be hit — the other sits under the
    // open menu — and fall back to a plain match.
    const alternatives = selector.split(' || ');
    const hittable = alternatives.map((a) => `${a} hittable`).join(' || ');
    const actionSelector = `${hittable} || ${selector}`;
    if (!browser) {
        const canHit = await callAgentDeviceMcp('is', {...base, predicate: 'exists', selector: hittable}).then(
            (text) => !/\bfalse\b/i.test(text),
            () => false,
        );
        if (!canHit) await scrollIntoView(hittable, base);
    }
    try {
        try {
            return await call({selector: actionSelector});
        } catch (error) {
            // Both copies hittable: web then takes the first in document order. agent-device
            // lists the candidates in tree order with their refs ("such as press: @e58-s1 …").
            const ref = /AMBIGUOUS_MATCH[\s\S]*?(@e\d+(?:-s\d+)?)/.exec(errorText(error))?.[1];
            if (ref) return await call({ref});
            // `hittable` doesn't see floating bars (the selection's Delete bar over the Details
            // panel's Tags field); agent-device refuses the action itself. Move it clear and retry.
            if (browser || !/target_covered/.test(errorText(error))) throw error;
            await scrollIntoView(hittable, base);
            return await call({selector: actionSelector});
        }
    } catch (error) {
        throw new Error(`${label}(${JSON.stringify(target.toString())}) failed: ${errorText(error)}`, {
            cause: error,
        });
    }
}

/** The route the app was last navigated to. A relaunch starts on the app's home route, while a
 *  browser reload stays on its URL, so `reload` goes back here. */
let currentPath: string | undefined;

/** The Ui commands on the agent-device session — the single implementation behind the
 *  app (`this.*`) and a browser tab the app opened (`getTab(name).*`, `browser`). */
function commandsFor(session: string, label: string, browser = false): Ui {
    const fail = (call: string, error: unknown) =>
        new Error(`${label}.${call} failed: ${error instanceof Error ? error.message : String(error)}`, {cause: error});
    const base = {session, platform: config.platform};
    const commands: Ui = {
        async shown(target: Target) {
            const exists = async (selector: Record<string, unknown>) => {
                try {
                    const text = await callAgentDeviceMcp('is', {...base, predicate: 'exists', ...selector});
                    return !/\bfalse\b/i.test(text);
                } catch (error) {
                    // agent-device 0.22 reports a missing element as "Selector did not match".
                    if (/false|absent|not found|no matching|no node|did not match/i.test(errorText(error)))
                        return false;
                    // A screen still being drawn (a cold Chrome tab): agent-device says to retry,
                    // and steps poll shown(), so this is "not yet".
                    if (/insufficient foreground app content|Retry after the app UI stabilizes/i.test(errorText(error)))
                        return false;
                    // A cold start on a slow emulator can ANR, and Android then closes the app's
                    // window, leaving the launcher in front. Bring the app back; steps poll
                    // shown(), so the next poll sees it.
                    if (!browser && /is foreground instead of/i.test(errorText(error))) {
                        await callAgentDeviceMcp('open', {...base, app: config.bundleId});
                        return false;
                    }
                    throw error;
                }
            };
            try {
                return await exists({selector: targetSelector(browser, target)});
            } catch (error) {
                throw fail(`shown(${JSON.stringify(target.toString())})`, error);
            }
        },
        async click(target: Target) {
            try {
                await withTarget(
                    'click',
                    (sel) => callAgentDeviceMcp('press', {...base, ...sel, settle: true}),
                    target,
                    browser,
                    base,
                );
            } catch (error) {
                throw fail(`click(${JSON.stringify(target.toString())})`, error);
            }
        },
        async doubleClick(target: Target) {
            // Mobile has no double click: what web opens with one, a touch screen opens with a tap.
            await commands.click(target);
        },
        async tap(target: Target) {
            await commands.click(target);
        },
        async fill(target: Target, text: string) {
            try {
                await withTarget(
                    'fill',
                    (sel) => callAgentDeviceMcp('fill', {...base, ...sel, text}),
                    target,
                    browser,
                    base,
                );
            } catch (error) {
                throw fail(`fill(${JSON.stringify(target.toString())}, ${JSON.stringify(text)})`, error);
            }
        },
        async press(key: string) {
            try {
                if (key === 'Enter') {
                    await callAgentDeviceMcp('keyboard', {...base, action: 'enter'});
                } else if (key === 'Escape' && config.platform === 'android') {
                    // Back dismisses a modal; with none open it closes the app, so never press it blind.
                    await callAgentDeviceMcp('back', {...base});
                } else if (key === 'Escape') {
                    await callAgentDeviceMcp('keyboard', {...base, action: 'press', key: 'escape'});
                } else if (key === 'Backspace') {
                    await callAgentDeviceMcp('keyboard', {...base, action: 'press', key: 'delete'});
                } else {
                    // Single printable key or named key (tab, space, …).
                    await callAgentDeviceMcp('keyboard', {...base, action: 'press', key});
                }
            } catch (error) {
                throw fail(`press(${JSON.stringify(key)})`, error);
            }
        },
        async getTab(name: string) {
            try {
                // Mobile has no tabs: the sign-in "tab" is the browser auth session the app
                // opened on Connect (a Chrome custom tab in the app's own task). agent-device
                // allows one session per device, so the app session drives it too.
                return commandsFor(session, `getTab(${JSON.stringify(name)})`, true);
            } catch {
                return undefined;
            }
        },
        async upload(target: Target, filePath: string) {
            if (!config.pickFile) {
                throw new Error(
                    `upload(${JSON.stringify(target.toString())}, ${JSON.stringify(filePath)}) is not implemented for ${config.platform} yet`,
                );
            }
            try {
                // The target opens the system document picker; the platform drives it from there.
                await commands.click(target);
                await config.pickFile(filePath, (tool, params = {}) => callAgentDeviceMcp(tool, {...base, ...params}));
            } catch (error) {
                throw fail(`upload(${JSON.stringify(target.toString())}, ${JSON.stringify(filePath)})`, error);
            }
        },
        async reload() {
            try {
                await callAgentDeviceMcp('open', {...base, app: config.bundleId, relaunch: true});
                if (currentPath) {
                    // The start-up redirect to Files would override a link sent before it, so wait
                    // for the signed-in shell (as the login step does) and then go back.
                    await callAgentDeviceMcp('wait', {...base, selector: 'id="Main menu"', timeoutMs: 60_000}).catch(
                        () => undefined,
                    );
                    await this.navigate(currentPath);
                }
            } catch (error) {
                throw fail('reload()', error);
            }
        },
        async navigate(path: string) {
            try {
                // A deep link in the app's scheme (app.json `scheme`): with the app running,
                // expo-router routes `acme://files/spaces/personal` to /files/spaces/personal.
                const url = `acme://${path.replace(/^\/+/, '')}`;
                currentPath = path;
                await callAgentDeviceMcp('open', {...base, app: config.bundleId, url, snapshot: false});
                // Like web's goto waiting for the load: the link is only dispatched, and the old
                // screen (e.g. Personal, listing the same file name as the trash) is still up.
                await callAgentDeviceMcp('wait', {...base, stable: true, quietMs: 1000, timeoutMs: 10_000}).catch(
                    () => undefined,
                );
            } catch (error) {
                throw fail(`navigate(${JSON.stringify(path)})`, error);
            }
        },
        async closeTab() {
            try {
                // A browser tab is dismissed with back, which returns to the app;
                // the app itself closes its session.
                if (browser) await callAgentDeviceMcp('back', {...base});
                else await callAgentDeviceMcp('close', {...base});
            } catch (error) {
                throw fail('closeTab()', error);
            }
        },
    };
    return commands;
}

class MobileWorld extends World {
    async click(target: Target) {
        return commandsFor(SESSION, 'this').click(target);
    }

    async doubleClick(target: Target) {
        return commandsFor(SESSION, 'this').doubleClick(target);
    }

    async tap(target: Target) {
        return commandsFor(SESSION, 'this').tap(target);
    }

    async fill(target: Target, text: string) {
        return commandsFor(SESSION, 'this').fill(target, text);
    }

    async press(key: string) {
        return commandsFor(SESSION, 'this').press(key);
    }

    async getTab(name: string) {
        return commandsFor(SESSION, 'this').getTab(name);
    }

    async shown(target: Target) {
        return commandsFor(SESSION, 'this').shown(target);
    }

    async upload(target: Target, filePath: string) {
        return commandsFor(SESSION, 'this').upload(target, filePath);
    }

    async reload() {
        return commandsFor(SESSION, 'this').reload();
    }

    async navigate(path: string) {
        return commandsFor(SESSION, 'this').navigate(path);
    }

    async closeTab() {
        return commandsFor(SESSION, 'this').closeTab();
    }
}

/**
 * Register the mobile World + lifecycle hooks for one platform.
 * `android/api.ts` / `ios/api.ts` are just this call with their config.
 * `E2E_AGENT_DEVICE_BIN` overrides the MCP server binary (e.g. a
 * `nix build` out-link); the default is `nix run` against simulator.nix.
 */
export function registerMobileApi(cfg: MobileConfig) {
    config = cfg;
    client = new Client({name: 'plaat-e2e', version: '1.0.0'});
    const bin = process.env.E2E_AGENT_DEVICE_BIN;
    transport = new StdioClientTransport({
        command: bin ?? 'nix',
        args: bin ? ['mcp'] : ['run', `github:n-at-han-k/simulator.nix${cfg.flakeTarget}`, '--', 'mcp'],
        env: {...process.env, AGENT_DEVICE_NO_UPDATE_NOTIFIER: '1'},
        stderr: 'ignore',
    });

    setWorldConstructor(MobileWorld);

    BeforeAll({timeout: 600_000}, async () => {
        await client.connect(transport);
        const device = process.env[cfg.deviceEnv] ?? cfg.defaultDevice;
        // In the session: it stays open between runs and owns the device, so agent-device
        // refuses a sessionless boot/apps/install (DEVICE_IN_USE).
        const base = {platform: cfg.platform, device, session: SESSION};
        await callAgentDeviceMcp('boot', {
            ...base,
            timeoutMs: 300_000,
            ...(cfg.platform === 'android' ? {headless: true} : {}),
        });
        await cfg.prepareDevice?.();
        // Install only onto a device that lacks the app (a fresh CI emulator). An app already
        // there is left alone, running and signed in: installing over it would stop it, and
        // reinstall would also wipe its data, so every run would cold start and sign in again.
        const installed = await callAgentDeviceMcp('apps', {...base, appsFilter: 'user-installed'});
        if (!installed.includes(`(${cfg.bundleId})`)) {
            const appPath = cfg.appPath(process.env.E2E_BUILD ?? 'debug');
            await callAgentDeviceMcp('install', {...base, app: cfg.bundleId, appPath});
        }
        // The debug build is an expo-dev-client shell: given Metro's port, agent-device opens
        // it onto the bundle (its expo-development-client URL) instead of the launcher screen,
        // and forwards the port. Later opens of the same app in this session reuse the hint.
        // agent-device launches the dev-client with disableAutoLaunch=1, so expo-dev-menu
        // stays closed instead of covering the app.
        await callAgentDeviceMcp('open', {
            ...base,
            app: cfg.bundleId,
            metroPort: Number(process.env.E2E_METRO_PORT ?? 8081),
            timeoutMs: 300_000,
        });
    });
}
