import {nested, type Context} from '@plaatfm/core/lib/traces/context';
import type {Attributes, Backend, Span} from '@plaatfm/core/lib/traces/backend/types';

/**
 * Spans to an OTLP/HTTP collector, batched. No SDK: the wire format is a JSON
 * document, and this writes it.
 *
 *   localStorage.traces = "otlp"            posts to /v1/traces
 *   localStorage.tracesUrl = "http://..."   somewhere else
 */
type Finished = {
    context: Context;
    parentId?: string;
    name: string;
    start: number;
    end: number;
    attributes: Attributes;
    error?: string;
};

const SERVICE = 'plaat-fm';
const FLUSH_MS = 5000;
const MAX_BATCH = 256;

/**
 * Set by whoever configures the api -- importing it from here would be a
 * cycle, since `request` is itself traced. Same origin until then, which is
 * right for the built app; the dev server sets it to the API's origin.
 */
let url = '/v1/traces';

export const setTracesEndpoint = (next: string) => {
    url = next;
};

/** OTLP wants nanoseconds since the epoch; performance.now() is ms since load. */
const epochNs = (ms: number) => String(Math.round((performance.timeOrigin + ms) * 1e6));

const value = (v: unknown) =>
    typeof v === 'number' ? {doubleValue: v} : typeof v === 'boolean' ? {boolValue: v} : {stringValue: String(v)};

const attrs = (a: Attributes) => Object.entries(a ?? {}).map(([key, v]) => ({key, value: value(v)}));

let batch: Finished[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

function send() {
    timer = undefined;
    if (!batch.length) return;
    const spans = batch;
    batch = [];

    const body = JSON.stringify({
        resourceSpans: [
            {
                resource: {attributes: attrs({'service.name': SERVICE})},
                scopeSpans: [
                    {
                        scope: {name: 'plaat-fm/traces'},
                        spans: spans.map((s) => ({
                            traceId: s.context.traceId,
                            spanId: s.context.parentId,
                            parentSpanId: s.parentId,
                            name: s.name,
                            kind: 1,
                            startTimeUnixNano: epochNs(s.start),
                            endTimeUnixNano: epochNs(s.end),
                            attributes: attrs(s.attributes),
                            status: s.error ? {code: 2, message: s.error} : {code: 1},
                        })),
                    },
                ],
            },
        ],
    });

    // keepalive, so the last batch still leaves on a closing page.
    void fetch(url, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body,
        keepalive: true,
    }).catch(() => {});
}

function finish(span: Finished) {
    batch.push(span);
    if (batch.length >= MAX_BATCH) return send();
    timer ??= setTimeout(send, FLUSH_MS);
}

let current: Context | undefined;

export const backend: Backend = {
    trace(name, attributes, fn) {
        const parent = current;
        const context = nested(parent);
        const start = performance.now();
        const collected: Record<string, unknown> = {...attributes};
        const span: Span = {set: (key, v) => (collected[key] = v)};

        current = context;

        const done = (error?: unknown) => {
            current = parent;
            finish({
                context,
                parentId: parent?.parentId,
                name,
                start,
                end: performance.now(),
                attributes: collected,
                error: error === undefined ? undefined : String(error),
            });
        };

        try {
            const result = fn(span);
            if (result instanceof Promise) {
                return result.then(
                    (v) => (done(), v),
                    (e) => {
                        done(e);
                        throw e;
                    },
                ) as typeof result;
            }
            done();
            return result;
        } catch (error) {
            done(error);
            throw error;
        }
    },
    context: () => current,
    setContext: (context) => {
        current = context;
    },
};
