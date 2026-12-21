import {trace} from '@/lib/traces';
import type {Extension} from '@plaatfm/extension-system/extension-types';

/**
 * The gem's Provider idea: the wrapping lives here, not in the twelve places
 * that call `action.run`. Applied once per registration rather than per press.
 */
export function traceActions(extensions: Extension[]) {
    for (const extension of extensions) {
        if (extension.type !== 'action') continue;
        const {action} = extension;
        const run = action.run;
        action.run = (ctx) => trace(`action.${action.id}`, {resources: ctx.resources?.length ?? 0}, () => run(ctx));
    }
    return extensions;
}
