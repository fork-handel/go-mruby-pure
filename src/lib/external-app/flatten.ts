import {getClosure} from '@/lib/external-app/closures';
import {isExpression, resolve, type Scope} from '@/lib/external-app/expressions';
import {applyModel, putState, type ModelRef} from '@/lib/external-app/models';
import {ALLOWED, datum, handler, type Dispatch, type Node} from '@/components/external-app/nodes';

/**
 * NodeView's resolution without React: the same walk, emitting data instead of
 * elements, so the GTK shell can build real widgets from it. Expressions are
 * resolved here because the model and the host's state live here -- Ruby gets
 * scalars, and a template arrives as one child per row.
 */
export type FlatNode = {
    component: string;
    props: Record<string, unknown>;
    /** Prop name -> handler id; the functions stay on this side. */
    actions: Record<string, string>;
    children: Record<string, FlatNode[]>;
};

export type Flattened = {
    nodes: FlatNode[];
    /** What the shell calls back with the id it was given. */
    handlers: Map<string, (value?: unknown) => void>;
};

type Data = {model: (key: string) => unknown[]; value: (key: string) => unknown};

/** JSON only: a resolved prop that cannot cross the bridge is not sent. */
const sendable = (value: unknown) =>
    typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';

function flattenNode(
    node: Node,
    dispatch: Dispatch,
    scope: Scope,
    data: Data,
    path: string,
    handlers: Flattened['handlers'],
): FlatNode | null {
    if (!ALLOWED[node.component]) {
        console.warn(`[nodes] not in the allowlist: ${node.component}`);
        return null;
    }

    const props: FlatNode['props'] = {};
    const actions: FlatNode['actions'] = {};

    for (const [key, value] of Object.entries(node.props ?? {})) {
        const bound = key.startsWith('on') ? handler(value) : undefined;

        if (bound && typeof bound === 'object' && 'write' in bound) {
            handlers.set(`${path}.${key}`, (argument) => putState(bound.write, datum(argument) ?? ''));
            actions[key] = `${path}.${key}`;
            continue;
        }

        if (bound) {
            const {action, target} =
                typeof bound === 'string'
                    ? {action: bound, target: undefined}
                    : {action: bound.action, target: resolve(bound.target, scope)};

            handlers.set(`${path}.${key}`, (argument) => dispatch(action, target ?? datum(argument)));
            actions[key] = `${path}.${key}`;
            continue;
        }

        const resolved = isExpression(value) ? resolve(value, scope) : value;
        if (sendable(resolved)) props[key] = resolved;
    }

    const children: FlatNode['children'] = {};

    for (const [slot, nodes] of Object.entries(node.children ?? {})) {
        children[slot] = nodes
            .map((child, index) => flattenNode(child, dispatch, scope, data, `${path}.${slot}.${index}`, handlers))
            .filter((child): child is FlatNode => child !== null);
    }

    // A template turns the model into rows; the template itself never moves.
    if (node.template) {
        const ref = node.props?.model as ModelRef | undefined;
        const rows = ref?.$model ? applyModel(data.model(ref.$model), ref, resolve(ref.filter?.search, scope)) : [];

        delete props.model;

        children.children = rows
            .map((row, index) =>
                flattenNode(
                    node.template as Node,
                    dispatch,
                    {...scope, item: row},
                    data,
                    `${path}.row.${index}`,
                    handlers,
                ),
            )
            .filter((child): child is FlatNode => child !== null);
    }

    return {component: node.component, props, actions, children};
}

/** Every contributed node at a slot, resolved. Extensions without one are skipped. */
export function flatten(extensions: readonly {id: string; node?: Node; dispatch?: Dispatch}[], data: Data): Flattened {
    const handlers: Flattened['handlers'] = new Map();
    const scope: Scope = {state: data.value, closure: getClosure};

    const nodes = extensions
        .filter((extension) => extension.node)
        .map((extension) =>
            flattenNode(extension.node as Node, extension.dispatch ?? (() => {}), scope, data, extension.id, handlers),
        )
        .filter((node): node is FlatNode => node !== null);

    return {nodes, handlers};
}
