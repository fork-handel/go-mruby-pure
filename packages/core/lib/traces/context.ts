/** W3C Trace Context, as the `traces` gem models it. */
export type Context = {
    /** 16 bytes, hex. */
    traceId: string;
    /** 8 bytes, hex: the span this one hangs off. */
    parentId: string;
    /** Bit 0 is sampled. */
    flags: number;
    state?: Record<string, string>;
    baggage?: Record<string, string>;
    /** Came off the wire rather than being made here. */
    remote?: boolean;
};

const hex = (bytes: number) => {
    const out = new Uint8Array(bytes);
    globalThis.crypto?.getRandomValues?.(out) ?? out.forEach((_, i) => (out[i] = Math.floor(Math.random() * 256)));
    return [...out].map((b) => b.toString(16).padStart(2, '0')).join('');
};

const pairs = (value?: string): Record<string, string> | undefined =>
    value
        ? Object.fromEntries(value.split(',').map((p) => p.split('=').map((s) => s.trim()) as [string, string]))
        : undefined;

/** A trace of its own. */
export const local = (flags = 1): Context => ({
    traceId: hex(16),
    parentId: hex(8),
    flags,
});

/** A child of `parent`, or a new trace when there is none. */
export const nested = (parent?: Context, flags = parent?.flags ?? 1): Context =>
    parent
        ? {traceId: parent.traceId, parentId: hex(8), flags, state: parent.state, baggage: parent.baggage}
        : local(flags);

export function parse(traceparent?: string, tracestate?: string, baggage?: string) {
    const [version, traceId, parentId, flags] = traceparent?.split('-') ?? [];
    if (version !== '00' || !traceId || !parentId || !flags) return undefined;
    return {
        traceId,
        parentId,
        flags: parseInt(flags, 16),
        state: pairs(tracestate),
        baggage: pairs(baggage),
        remote: true,
    } satisfies Context;
}

export const traceparent = (context: Context) =>
    `00-${context.traceId}-${context.parentId}-${context.flags.toString(16).padStart(2, '0')}`;
