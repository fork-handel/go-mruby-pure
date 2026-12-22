import {BehaviorSubject} from 'rxjs';

/**
 * Named pure functions a node may call, Blueprint's `$closure(...)`. The host
 * owns them as it owns components and evaluators: a function cannot be JSON,
 * so an app names one.
 *
 * Pure in Blueprint's sense -- only its arguments, never host state -- which is
 * what makes it safe to run once per row on every rebind.
 */
export type Closure = (...args: unknown[]) => unknown;

type State = {closures: Record<string, Closure>};

const subject = new BehaviorSubject<State>({closures: {}});

export function registerClosures(closures: Record<string, Closure>) {
    subject.next({closures: {...subject.value.closures, ...closures}});
    return () => {
        const next = {...subject.value.closures};
        for (const name of Object.keys(closures)) delete next[name];
        subject.next({closures: next});
    };
}

export const getClosure = (name: string): Closure | undefined => subject.value.closures[name];

/** The ones the runtime brings, enough to express a row without a code change. */
export const coreClosures: Record<string, Closure> = {
    'core.join': (...args) => args.filter((a) => a !== undefined && a !== null && a !== '').join(' '),
    'core.initials': (value) =>
        String(value ?? '')
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join(''),
    'core.not': (value) => !value,
    'core.eq': (left, right) => left === right,
    'core.first': (value) => (Array.isArray(value) ? value[0] : undefined),
    'core.length': (value) => (Array.isArray(value) ? value.length : 0),
};
