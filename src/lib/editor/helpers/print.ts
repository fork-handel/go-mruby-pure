/**
 * web-pkg/src/editor/helpers/print.ts. Upstream inlines its stylesheet with
 * Vite's `?raw` import, which Metro has no equivalent for, so the caller's
 * window styles are what the printed copy inherits.
 */
export function printEditorContent(editor: {getHTML: () => string}, title: string) {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.position = 'fixed';
    frame.style.right = '0';
    frame.style.bottom = '0';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    document.body.appendChild(frame);

    const doc = frame.contentDocument;
    if (!doc) {
        frame.remove();
        return;
    }

    doc.open();
    doc.write(
        `<!doctype html><html><head><title>${title}</title></head>` +
            `<body><div class="">${editor.getHTML()}</div></body></html>`,
    );
    doc.close();

    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    // The dialog is modal, so the frame can go as soon as it returns.
    setTimeout(() => frame.remove(), 0);
}
