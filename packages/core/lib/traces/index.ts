import {backend as consoleBackend} from '@plaatfm/core/lib/traces/backend/console';
import {backend as noopBackend} from '@plaatfm/core/lib/traces/backend/noop';
import {backend as otlpBackend, setTracesEndpoint} from '@plaatfm/core/lib/traces/backend/otlp';
import {local, parse, traceparent, type Context} from '@plaatfm/core/lib/traces/context';
import type {Attributes, Backend, Span} from '@plaatfm/core/lib/traces/backend/types';

export type {Context} from '@plaatfm/core/lib/traces/context';
export type {Span} from '@plaatfm/core/lib/traces/backend/types';

/**
 * socketry/traces, as the GTK shell uses it: `trace` is the only thing call
 * sites know, and which backend answers is chosen at boot. Nothing names a
 * vendor, and with no backend selected a span is one function call.
 *
 *   localStorage.traces = "console"   the tree, in the console
 *   localStorage.traces = "otlp"      spans to the collector
 *
 * Native reads EXPO_PUBLIC_TRACES, which Metro inlines. Reload to change it --
 * the backend is resolved once, as TRACES_BACKEND is.
 */
const BACKENDS: Record<string, Backend> = {
    console: consoleBackend,
    otlp: otlpBackend,
};

const selected = (): Backend => {
    try {
        const name = globalThis.localStorage?.traces || process.env.EXPO_PUBLIC_TRACES || '';
        return BACKENDS[name] ?? noopBackend;
    } catch {
        return noopBackend;
    }
};

const backend = selected();

/** Where the otlp backend posts. The app sets it beside `configureApi`. */
export const configureTraces = (endpoint: string) => setTracesEndpoint(endpoint);

/** Whether anything is listening -- for work only worth doing when traced. */
export const active = () => backend !== noopBackend;

export const currentContext = () => backend.context();

/** `Traces.trace_context=`: what the next span hangs off. */
export const setContext = (context?: Context) => backend.setContext(context);

/** A fresh root, for the start of something the user asked for. */
export const startTrace = () => backend.setContext(local());

/** Runs `fn` with `context` as the parent, and puts back what was there. */
export function withContext<T>(context: Context | undefined, fn: () => T): T {
    const previous = backend.context();
    backend.setContext(context);
    try {
        return fn();
    } finally {
        backend.setContext(previous);
    }
}

/** A span around `fn`. Async is awaited, so the span covers the whole thing. */
export function trace<T>(name: string, fn: (span: Span) => T): T;
export function trace<T>(name: string, attributes: Attributes, fn: (span: Span) => T): T;
export function trace<T>(
    name: string,
    attributesOrFn: Attributes | ((span: Span) => T),
    maybeFn?: (span: Span) => T,
): T {
    const fn = (maybeFn ?? attributesOrFn) as (span: Span) => T;
    const attributes = maybeFn ? (attributesOrFn as Attributes) : undefined;
    return backend.trace(name, attributes, fn);
}

/** Puts the current span on outgoing headers, so the server continues it. */
export function inject(headers: Record<string, string>) {
    const context = backend.context();
    if (!context) return headers;
    headers.traceparent = traceparent(context);
    if (context.state) {
        headers.tracestate = Object.entries(context.state)
            .map(([k, v]) => `${k}=${v}`)
            .join(',');
    }
    return headers;
}

/** The other side of `inject`, for a trace that started somewhere else. */
export const extract = (headers: Record<string, string | undefined>) =>
    parse(headers.traceparent, headers.tracestate, headers.baggage);
