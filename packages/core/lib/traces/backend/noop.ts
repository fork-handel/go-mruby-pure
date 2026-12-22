import type {Backend} from '@plaatfm/core/lib/traces/backend/types';

/** The default: no context, no cost. The block runs and that is all. */
const noSpan = {set: () => {}};

export const backend: Backend = {
    trace: (_name, _attributes, fn) => fn(noSpan),
    context: () => undefined,
    setContext: () => {},
};
