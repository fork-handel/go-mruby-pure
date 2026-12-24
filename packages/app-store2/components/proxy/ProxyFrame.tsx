import {createElement} from 'react';

interface ProxyFrameProps {
    /** The host the proxy answers on, under the domain of this one: `operaton` is operaton.localhost beside store2.localhost. */
    host: string;
    title: string;
}

/**
 * The app is the page of another service, framed: app-store2 reverse-proxies it on a host of its own (metro.config.js, proxy_),
 * signs the launch's user in when the frame enters with the launch id, and keeps the credentials from there on.
 */
export function ProxyFrame({host, title}: ProxyFrameProps) {
    const id = new URLSearchParams(location.search).get('s') ?? '';
    const domain = location.hostname.replace(/^[^.]+\./, '');
    const src = `${location.protocol}//${host}.${domain}${
        location.port ? `:${location.port}` : ''
    }/__enter?s=${encodeURIComponent(id)}`;

    return createElement('iframe', {
        src,
        title,
        allow: 'clipboard-read; clipboard-write; fullscreen',
        style: {
            border: 0,
            width: '100%',
            height: '100%',
            position: 'fixed',
            inset: 0,
        },
    });
}
