const FADE_MS = 250;

/**
 * Remove the boot spinner from public/index.html. It lives beside #root, not
 * inside it, so React's container stays empty and React alone owns it.
 */
export function hideBootSplash(): void {
    if (typeof document === 'undefined') return;
    const splash = document.getElementById('boot-splash');
    if (!splash) return;
    splash.style.opacity = '0';
    setTimeout(() => splash.parentNode?.removeChild(splash), FADE_MS);
}
