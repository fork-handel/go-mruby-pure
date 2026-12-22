import type {Context} from '@plaatfm/core/lib/traces/context';

/** What a backend hands the traced block: somewhere to put attributes. */
export type Span = {
    set: (key: string, value: unknown) => void;
};

export type Attributes = Record<string, unknown> | undefined;

/**
 * The whole of what a backend implements. Everything else -- inject, extract,
 * the public `trace` -- is built on these and is the same whichever is loaded.
 */
export type Backend = {
    trace: <T>(name: string, attributes: Attributes, fn: (span: Span) => T) => T;
    context: () => Context | undefined;
    setContext: (context?: Context) => void;
};
