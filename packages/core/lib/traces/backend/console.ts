import {debug} from '@plaatfm/ui/debug';
import {nested, type Context} from '@plaatfm/core/lib/traces/context';
import type {Backend} from '@plaatfm/core/lib/traces/backend/types';

/**
 * The GTK shell's backend (linux/lib/traces/backend/plaat_fm.rb), here:
 * spans as indented log lines, so a trace reads as the tree the app walked.
 *
 *   localStorage.traces = "console"
 *   localStorage.debug  = "plaat:trace"
 */
const log = debug('plaat:trace');

const tail = (attributes: Record<string, unknown> | undefined) =>
    attributes
        ? ` ${Object.entries(attributes)
              .map(([k, v]) => `${k}=${v}`)
              .join(' ')}`
        : '';

let current: Context | undefined;
let depth = 0;

export const backend: Backend = {
    trace(name, attributes, fn) {
        const parent = current;
        const indent = '  '.repeat(depth);
        const started = performance.now();

        log(`${indent}${name}${tail(attributes)}`);
        current = nested(parent);
        depth += 1;

        const done = () => {
            current = parent;
            depth -= 1;
            log(`${indent}${name} ${(performance.now() - started).toFixed(1)}ms`);
        };

        try {
            const result = fn({set: (key, value) => log(`${indent}  ${name} ${key}=${value}`)});
            if (result instanceof Promise) return result.finally(done) as typeof result;
            done();
            return result;
        } catch (error) {
            done();
            throw error;
        }
    },
    context: () => current,
    setContext: (context) => {
        current = context;
    },
};
