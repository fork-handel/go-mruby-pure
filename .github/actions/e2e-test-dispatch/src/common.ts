export const LANES = ['e2e-ios', 'e2e-ipad', 'e2e-android', 'e2e-web'] as const;
export type Lane = (typeof LANES)[number];
export const SHA = /^[0-9a-f]{40}$/;
export const PR_NUMBER = /^[1-9][0-9]{0,6}$/;
export const TRUSTED = /^(?:main|release-[0-9]+\.[0-9]+)$/;
export const REPO_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
export const SERVER_IMAGE =
    /^((docker\.io|index\.docker\.io)\/)?(mattermost|mattermostdevelopment)\/mattermost-enterprise(-fips)?-edition:[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/;

export interface Pull {
    number?: number;
    state?: string;
    changed_files?: number | null;
    head?: {sha?: string; ref?: string; repo?: {full_name?: string | null} | null};
    base?: {ref?: string};
}

export function isLane(name: string): name is Lane {
    return (LANES as readonly string[]).includes(name);
}

/** The first lane token start should refuse, including an empty one from a trailing comma. */
export function firstBadLane(raw: string): string | undefined {
    for (const name of raw.split(',')) {
        if (!isLane(name)) return name;
    }
    return undefined;
}

export type Device =
    | {platform: 'ios'; name: string; os: string}
    | {platform: 'android'; avd: string; apiLevel: string}
    | {platform: 'web'};

const IPHONE: Device = {platform: 'ios', name: 'iPhone 17 Pro', os: 'iOS 26.2'};
const PIXEL_TABLET: Device = {platform: 'android', avd: 'e2e_pixel_tablet', apiLevel: '35'};

/**
 * Each lane's simulator or emulator. E2E Tests passes it to the lane's template, and the lane's commit status is
 * named after it, so a device change renames the status. e2e-ios's simulator is IOS_SIMULATOR and e2e-android's AVD
 * ANDROID_AVD in test/e2e/<platform>/api.ts. e2e-web drives a browser: no device, and its status is e2e-test/e2e-web.
 */
export const LANE_DEVICE: Record<Lane, Device> = {
    'e2e-ios': IPHONE,
    'e2e-ipad': {platform: 'ios', name: 'iPad Pro 13-inch (M5)', os: 'iOS 26.2'},
    'e2e-android': PIXEL_TABLET,
    'e2e-web': {platform: 'web'},
};

const slug = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

/** iphone-17-pro, ipad-pro-13-inch-m5, pixel-tablet-api-35; empty for the web. */
export function deviceSlug(device: Device): string {
    if (device.platform === 'web') return '';
    if (device.platform === 'ios') return slug(device.name);
    return `${slug(device.avd.replace(/^e2e_/, ''))}-api-${device.apiLevel}`;
}

/** The lane's commit status: e2e-test/e2e-<ios|android>-<device>, e.g. e2e-test/e2e-ios-iphone-17-pro, or e2e-test/e2e-web. */
export function laneContext(lane: Lane): string {
    const device = LANE_DEVICE[lane];
    if (device.platform === 'web') return `e2e-test/${lane}`;
    return `e2e-test/${lane.split('-')[0]}-${device.platform}-${deviceSlug(device)}`;
}

/** The template inputs that pick the lane's device. */
export function deviceInputs(lane: Lane): Record<string, string> {
    const device = LANE_DEVICE[lane];
    if (device.platform === 'web') return {};
    if (device.platform === 'ios') return {ios_device_name: device.name, ios_device_os_name: device.os};
    return {android_avd_name: device.avd, android_api_level: device.apiLevel};
}

export function repoPath(repo: string): string {
    const [owner, name] = repo.split('/');
    if (!owner || !name || repo.split('/').length !== 2)
        throw new Error('refusing to call GitHub without a repository');
    return `${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
}
