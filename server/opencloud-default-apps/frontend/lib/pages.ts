import pages from "virtual:pages"

/**
 * One bundle holds every route group, so a page key carries the app it
 * belongs to -- "contacts/index", not "index". The server names pages without
 * it, because its router already mounted the group; the app is the first
 * segment of the path the browser is on.
 */
export const appName = () => globalThis.location?.pathname.split("/")[2] ?? ""

export const pageKey = (name: string) => `${appName()}/${name}`

export const pageFor = (name: string) => pages[pageKey(name)]

export { pages }
