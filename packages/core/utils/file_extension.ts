/** The extension of `name`, lower-cased, without the dot — Resource.extension in web. */
export function extensionOf(name: string) {
    const dot = name.lastIndexOf('.');
    return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}
