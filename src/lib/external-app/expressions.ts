/**
 * Blueprint's expressions, as JSON. The four forms its reference defines --
 * lookups, closures, casts and try -- with one addition, `$state`, for a value
 * the host holds rather than the item.
 *
 * An expression is data, so it crosses a channel. A closure is named, never
 * shipped: the host owns the function, as it owns components and evaluators.
 */
export type Expression =
    /** `bind template.item as <$Card>.full_name`, dotted for a chain. */
    | {$item: string}
    /** A value the host holds: what a filter reads and an entry writes. */
    | {$state: string}
    /**
     * `$format_bytes(template.file-size) as <string>`. Pure: it may only use its
     * arguments, never the host's state -- Blueprint's own constraint, and what
     * makes it safe to evaluate per row.
     */
    | {$closure: string; args?: Expression[]; as?: 'string' | 'number' | 'boolean'}
    /** `try { a, b }`: the first that resolves to something. */
    | {$try: Expression[]}
    /** Anything else is itself. */
    | string
    | number
    | boolean
    | null
    | Expression[]
    | {[key: string]: unknown};

export type Scope = {
    /** The row's object, for `$item`. Absent outside a template. */
    item?: unknown;
    state: (key: string) => unknown;
    closure: (name: string) => ((...args: unknown[]) => unknown) | undefined;
};

const sigil = (value: unknown, key: string) =>
    typeof value === 'object' && value !== null && !Array.isArray(value) && key in value;

/** `a.b.0.c` over plain objects and arrays, which is Blueprint's lookup chain. */
function lookup(subject: unknown, path: string) {
    return path.split('.').reduce<unknown>((value, step) => {
        if (value === null || value === undefined) return undefined;
        return (value as Record<string, unknown>)[step];
    }, subject);
}

const cast = (value: unknown, as: string | undefined) => {
    if (as === 'string') return value === undefined || value === null ? '' : String(value);
    if (as === 'number') return Number(value);
    if (as === 'boolean') return !!value;
    return value;
};

/** Resolves one expression. Anything without a sigil is already its own value. */
export function resolve(expression: unknown, scope: Scope): unknown {
    if (sigil(expression, '$item')) {
        const {$item} = expression as {$item: string};
        return lookup(scope.item, $item);
    }

    if (sigil(expression, '$state')) {
        const {$state} = expression as {$state: string};
        return scope.state($state);
    }

    if (sigil(expression, '$closure')) {
        const {$closure, args, as} = expression as {
            $closure: string;
            args?: Expression[];
            as?: string;
        };
        const fn = scope.closure($closure);
        if (!fn) {
            if (process.env.NODE_ENV !== 'production') throw new Error(`closure not found: ${$closure}`);
            console.warn(`closure not found: ${$closure}`);
            return undefined;
        }
        return cast(fn(...(args ?? []).map((arg) => resolve(arg, scope))), as);
    }

    if (sigil(expression, '$try')) {
        const {$try} = expression as {$try: Expression[]};
        for (const candidate of $try) {
            const value = resolve(candidate, scope);
            if (value !== undefined && value !== null && value !== '') return value;
        }
        return undefined;
    }

    return expression;
}

/** True when a value is an expression rather than a plain prop. */
export const isExpression = (value: unknown) =>
    sigil(value, '$item') || sigil(value, '$state') || sigil(value, '$closure') || sigil(value, '$try');
