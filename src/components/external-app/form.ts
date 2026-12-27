import type {IconName} from '@plaatfm/ui/GtkImage';

/** What launching an external app hands back: its url, and the token form posted to it. */
export type ExternalAppSession = {
    url: string;
    formParameters: Record<string, string>;
    accessToken: string;
    /** Unix milliseconds. */
    expiresAt: number;
};

export type ExternalAppFrameProps = ExternalAppSession & {
    /** Keys the channel, so anything can reach this app while it is mounted. */
    appId: string;
    name: string;
    /** The app's own view, carried on the route a contributed entry points at. */
    view?: string;
    allow?: string;
    icon?: IconName;
};

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/**
 * The token form as a self-submitting document, for the native WebView -- the
 * web build posts a real form into the frame instead.
 */
export function autoSubmitForm(url: string, formParameters: Record<string, string>) {
    const inputs = Object.entries(formParameters)
        .map(([name, value]) => `<input type="hidden" name="${escape(name)}" value="${escape(String(value))}">`)
        .join('');
    return `<!doctype html><html><head><meta name="color-scheme" content="light dark"></head><body style="margin:0;background:transparent">
<form id="f" method="post" action="${escape(url)}">${inputs}</form>
<script>document.getElementById("f").submit()</script>
</body></html>`;
}
