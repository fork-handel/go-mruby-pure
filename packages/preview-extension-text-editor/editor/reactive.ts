/**
 * The three reactive primitives upstream's editor code uses, in plain
 * TypeScript.
 *
 * A `Ref` there is a mutable box and a `computed` is a lazy getter -- nothing
 * in the editor layer needs scheduling or dependency tracking, because the
 * toolbar re-renders off the editor's own transactions. So the ported files
 * keep their shape without a reactivity library behind them.
 */
export type Ref<T> = {value: T};

export const ref = <T>(value: T): Ref<T> => ({value});

export const computed = <T>(get: () => T): Readonly<Ref<T>> => ({
    get value() {
        return get();
    },
});

export const unref = <T>(value: Ref<T> | T): T =>
    value && typeof value === 'object' && 'value' in (value as object) ? (value as Ref<T>).value : (value as T);

/** Vue marks components so it will not make them reactive. Nothing to do here. */
export const markRaw = <T>(value: T): T => value;

/** Reads a value, a box or a getter -- upstream's `toValue`. */
export const toValue = <T>(source: T | Ref<T> | (() => T)): T =>
    typeof source === 'function' ? (source as () => T)() : unref(source as Ref<T> | T);
