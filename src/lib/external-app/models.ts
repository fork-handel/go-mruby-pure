import {useState} from 'react';

import {BehaviorSubject} from 'rxjs';

import useDidMount from '@plaatfm/ui/useDidMount';
import {subscribe, type Message} from '@/lib/external-app/channel';

/** `FilterListModel` + `SortListModel`, as the model descriptor declares them. */
export type ModelRef = {
    $model: string;
    filter?: {property: string; search?: unknown};
    sort?: {property: string; desc?: boolean}[];
};

type State = {
    models: Record<string, unknown[]>;
    values: Record<string, unknown>;
};

/** App -> host: the rows behind a `$model`. */
export const SET_MODEL = 'SET_MODEL';

/** App -> host: a value behind a `$state`. */
export const SET_STATE = 'SET_STATE';

/**
 * The data a node binds to, kept apart from the layout that displays it.
 * Blueprint's split: the template is config and never moves, the model is a
 * list that changes and emits, and only what binds to it rebinds.
 *
 * This is why a filter result no longer re-registers an extension -- the UI
 * is not what travels, the rows are.
 */
const subject = new BehaviorSubject<State>({models: {}, values: {}});

const scoped = (appId: string, key: string) => (key.includes('.') ? key : `${appId}.${key}`);

export function setModel(appId: string, key: string, items: unknown[]) {
    const current = subject.value;
    subject.next({
        ...current,
        models: {...current.models, [scoped(appId, key)]: items},
    });
}

export function setStateValue(appId: string, key: string, value: unknown) {
    const current = subject.value;
    subject.next({
        ...current,
        values: {...current.values, [scoped(appId, key)]: value},
    });
}

/** Host-side too: what a search entry writes as it is typed. */
export const putState = (key: string, value: unknown) => {
    const current = subject.value;
    subject.next({
        ...current,
        values: {...current.values, [key]: value},
    });
};

export const getModel = (key: string) => subject.value.models[key] ?? [];
export const getStateValue = (key: string) => subject.value.values[key];

export function useModels() {
    const [state, setState] = useState<State>(subject.value);

    useDidMount(() => {
        const sub = subject.subscribe(setState);
        return () => sub.unsubscribe();
    });

    return {
        model: (key: string) => (state.models[key] ?? []) as unknown[],
        value: (key: string) => state.values[key],
    };
}

/** Drops an app's data when it goes away. */
export function dropData(appId: string) {
    const current = subject.value;
    let changed = false;
    const models = {...current.models};
    for (const key of Object.keys(models)) {
        if (key.startsWith(`${appId}.`)) {
            delete models[key];
            changed = true;
        }
    }
    const values = {...current.values};
    for (const key of Object.keys(values)) {
        if (key.startsWith(`${appId}.`)) {
            delete values[key];
            changed = true;
        }
    }
    if (changed) {
        subject.next({models, values});
    }
}

/** Started once at boot, beside the other channel watchers. */
export function watchData() {
    return subscribe((appId: string, message: Message) => {
        if (message.event === SET_MODEL) {
            const {key, items} = (message.data ?? {}) as {key?: string; items?: unknown[]};
            if (key) setModel(appId, key, Array.isArray(items) ? items : []);
            return;
        }

        if (message.event === SET_STATE) {
            const {key, value} = (message.data ?? {}) as {key?: string; value?: unknown};
            if (key) setStateValue(appId, key, value);
        }
    });
}

const at = (row: unknown, path: string) =>
    path.split('.').reduce<unknown>((v, step) => (v == null ? undefined : (v as never)[step]), row);

export function applyModel(items: unknown[], ref: ModelRef, search: unknown) {
    let out = items;

    if (ref.filter) {
        const needle = String(search ?? '')
            .trim()
            .toLowerCase();
        if (needle) {
            const property = ref.filter.property;
            out = out.filter((row) =>
                String(at(row, property) ?? '')
                    .toLowerCase()
                    .includes(needle),
            );
        }
    }

    for (const key of [...(ref.sort ?? [])].reverse()) {
        out = [...out].sort((left, right) => {
            const a = at(left, key.property);
            const b = at(right, key.property);
            const order = a === b ? 0 : (a ?? '') > (b ?? '') ? 1 : -1;
            return key.desc ? -order : order;
        });
    }

    return out;
}
