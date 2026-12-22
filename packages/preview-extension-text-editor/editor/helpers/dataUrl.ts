/** web-pkg/src/helpers' `arrayBufferToDataUrl`, which the image actions inline with. */
export function arrayBufferToDataUrl(buffer: ArrayBuffer, mimeType: string) {
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(new Blob([buffer], {type: mimeType}));
    });
}
