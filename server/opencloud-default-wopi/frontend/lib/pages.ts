import pages from "virtual:pages"

/**
 * One route group, `app/(wopi)`, so a page key always carries that name: the vite plugin keys
 * pages by their path with the parens stripped, and the server names them without the group
 * because its router already mounted it.
 */
const GROUP = "wopi"

export const pageKey = (name: string) => `${GROUP}/${name}`

export { pages }
