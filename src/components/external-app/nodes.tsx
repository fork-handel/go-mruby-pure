import type {ComponentType} from 'react';
import {getClosure} from '@/lib/external-app/closures';
import {isExpression, resolve, type Scope} from '@/lib/external-app/expressions';
import {applyModel, putState, useModels, type ModelRef} from '@/lib/external-app/models';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwSplitButton from '@plaatfm/ui/AdwSplitButton';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwSidebar from '@plaatfm/ui/AdwSidebar';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import AdwSidebarItem from '@plaatfm/ui/AdwSidebarItem';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkColumnViewRow from '@plaatfm/ui/GtkColumnViewRow';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import GtkSearchBar from '@plaatfm/ui/GtkSearchBar';

/**
 * An `on*` prop: a bare action name, one with the argument to send, or a write
 * into host state. A write never leaves the host -- it is what lets a filter
 * entry narrow a list as it is typed, with no round trip to the app.
 */
export type Handler = string | {action: string; target?: unknown} | {write: string};

export type Dispatch = (action: string, target?: unknown) => void;

/**
 * What an app sends when it wants something rendered. Inertia's page object:
 * a component named by string and plain JSON props, resolved against a
 * registry the host owns. The app never ships a component, which is what lets
 * the same node render as React here and as a real widget in linux.
 */
export type Node = {
    /** A key of ALLOWED. Anything else renders nothing. */
    component: string;
    /**
     * JSON only. A prop named `on*` is an action rather than a function -- either
     * a bare name, or a name with the argument to send:
     *
     *   onPress: "tasks.new"
     *   onPress: { action: "contacts.open", target: "ada" }
     *
     * With no explicit target the handler's own first argument is sent, which is
     * what carries the text out of `GtkSearchBar.onChangeText`.
     */
    props?: Record<string, unknown>;
    /** Nodes for the props that take elements -- prefix, suffix, filter, children. */
    children?: Record<string, Node[]>;
    /**
     * One row's layout, Blueprint's `template ListItem`. Declared once and never
     * re-sent: what changes is the model it is rendered against, so a filter
     * result rebinds rows instead of rebuilding the pane.
     */
    template?: Node;
};

/**
 * The components an app may name. Deliberately a list and not the whole of
 * components/adw: the structural ones (AdwApplicationWindow,
 * AdwOverlaySplitView, AdwToolbarView) would let a guest hand itself the
 * window. Grown as apps need more.
 */
export const ALLOWED: Record<string, ComponentType<Record<string, unknown>>> = {
    AdwActionRow,
    AdwAvatar,
    AdwPreferencesGroup,
    AdwSidebar,
    AdwSidebarItem,
    AdwSplitButton,
    AdwStatusPage,
    GtkBox,
    GtkButton,
    GtkColumnViewRow,
    GtkImage,
    GtkLabel,
    GtkModelButton,
    GtkScrolledWindow,
    GtkSearchBar,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>;

/** A handler argument worth forwarding: JSON, not a DOM or RN event. */
export const datum = (value: unknown) =>
    typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined;

export const handler = (value: unknown): Handler | undefined => {
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && value !== null && '$write' in value) {
        const {$write} = value as {$write: unknown};
        if (typeof $write === 'string') return {write: $write};
    }
    if (typeof value === 'object' && value !== null && 'action' in value) {
        const {action, target} = value as {action: unknown; target?: unknown};
        if (typeof action === 'string') return {action, target};
    }
    return undefined;
};

/** Turns a node's data props into real ones. `dispatch` is what an action does. */
function props(node: Node, dispatch: Dispatch, scope: Scope) {
    const out: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(node.props ?? {})) {
        const bound = key.startsWith('on') ? handler(value) : undefined;
        // A write stays here: the entry's text lands in host state and the list's
        // filter reads it, so typing narrows without asking the app anything.
        if (bound && typeof bound === 'object' && 'write' in bound) {
            out[key] = (...args: unknown[]) => putState(bound.write, datum(args[0]) ?? '');
            continue;
        }

        if (bound) {
            const {action, target} =
                typeof bound === 'string'
                    ? {action: bound, target: undefined}
                    : {action: bound.action, target: resolve(bound.target, scope)};
            // No declared target: the handler's own argument is the argument, but
            // only when it is data. `onChangeText` hands over the text; `onPress`
            // hands over a press event, which is neither ours to send nor
            // structured-cloneable -- postMessage throws on it.
            out[key] = (...args: unknown[]) => dispatch(action, target ?? datum(args[0]));
            continue;
        }
        // A binding is resolved here; anything else is already its own value.
        out[key] = isExpression(value) ? resolve(value, scope) : value;
    }

    for (const [key, nodes] of Object.entries(node.children ?? {})) {
        out[key] = nodes.map((child, index) => (
            <NodeView key={index} node={child} dispatch={dispatch} item={scope.item} />
        ));
    }

    return out;
}

/** Renders one node, its template's rows, and its children, from the registry. */
export default function NodeView({
    node,
    dispatch,
    item,
}: {
    node: Node;
    dispatch: Dispatch;
    /** The row's object while rendering a template, for `$item`. */
    item?: unknown;
}) {
    const data = useModels();
    const Component = ALLOWED[node.component];

    const scope: Scope = {item, state: data.value, closure: getClosure};

    if (!Component) {
        console.warn(`[nodes] not in the allowlist: ${node.component}`);
        return null;
    }

    const resolved = props(node, dispatch, scope);

    // A template turns the model into rows. The template itself never changed;
    // only the rows it is bound against did.
    if (node.template) {
        const ref = node.props?.model as ModelRef | undefined;
        const rows = ref?.$model ? applyModel(data.model(ref.$model), ref, resolve(ref.filter?.search, scope)) : [];

        delete resolved.model;

        return (
            <Component {...resolved}>
                {rows.map((row, index) => (
                    <NodeView key={index} node={node.template as Node} dispatch={dispatch} item={row} />
                ))}
            </Component>
        );
    }

    return <Component {...resolved} />;
}

/** What a search entry writes, so a filter can read it without a round trip. */
export {putState};
