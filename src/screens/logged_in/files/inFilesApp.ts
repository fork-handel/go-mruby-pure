import type {Rule} from '@plaatfm/extension-system/visibility';

/** The files app's chrome belongs to its own screens, not to whatever is open. */
export const inFilesApp: Rule = {context: 'app.navigation.app', equals: 'files'};
