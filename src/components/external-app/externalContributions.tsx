import {setContributionsHandler} from '@plaatfm/core/commands/local/app';
import type {IconName} from '@plaatfm/ui/GtkImage';
import NodeView, {type Node} from '@/components/external-app/nodes';
import {ACTIVATE, CONTRIBUTE, emitTo, subscribe, type Message} from '@/lib/external-app/channel';
import {registerExtension, type Extension, type ExtensionType} from '@plaatfm/extension-system/extension-types';
import type {Rule} from '@plaatfm/extension-system/visibility';

/**
 * What an app sends under CONTRIBUTE. Functions cannot be JSON, so a label is
 * data and behaviour is the extension's own id: the host fires ACTIVATE back at
 * the app that declared it, which is why nothing needs to be bound at
 * declaration time.
 */
type Contributed = {
    id: string;
    type: ExtensionType;
    extensionPointIds: string[];
    label?: string;
    icon?: string;
    href?: string;
    priority?: number;
    activeFor?: string[];
    /** When it applies. Defaults to "while this app's screen is open". */
    isVisible?: Rule;
    /** What to render, for a slot that takes a component. */
    node?: Node;
    extra?: Record<string, unknown>;
};

/** One teardown per app, so re-registering replaces the set rather than adding to it. */
const registered = new Map<string, () => void>();

function rehydrate(appId: string, entry: Contributed): Extension {
    const press = () => emitTo(appId, ACTIVATE, {id: entry.id});
    // An app's contribution is its own unless it says otherwise: a slot like the
    // primary action is shared by every app, so without this each one's button
    // would sit on every other app's screen.
    // ... except the menu entry that gets you to the app, which has to show from every other app.
    const isVisible =
        entry.isVisible ?? (entry.type === 'appMenuItem' ? undefined : {context: 'app.navigation.app', equals: appId});

    // A component cannot be JSON, so an app fills a component slot by naming one
    // the host owns and sending its props -- Inertia's page object. Behaviour is
    // an action name in those props, fired back at the app that declared it.
    if (entry.type === 'customComponent') {
        const node = entry.node;
        const dispatch = (action: string, target?: unknown) => emitTo(appId, ACTIVATE, {action, target, id: entry.id});

        return {
            id: entry.id,
            type: 'customComponent',
            extensionPointIds: entry.extensionPointIds,
            isVisible,
            // Carried as well as rendered: a host that draws real widgets rather
            // than React needs the data, and cannot get it back out of a component.
            node,
            dispatch,
            render: () => (node ? <NodeView node={node} dispatch={dispatch} /> : null),
        };
    }

    return {
        ...entry.extra,
        id: entry.id,
        type: entry.type,
        extensionPointIds: entry.extensionPointIds,
        ...(entry.label === undefined ? {} : {label: () => entry.label as string}),
        ...(entry.icon === undefined ? {} : {icon: entry.icon as IconName}),
        ...(entry.href === undefined ? {} : {href: entry.href}),
        ...(entry.priority === undefined ? {} : {priority: entry.priority}),
        ...(entry.activeFor === undefined ? {} : {activeFor: entry.activeFor}),
        isVisible,
        // The entry that gets you to the app has nobody to tell yet -- the app is not open -- so it
        // navigates by its href instead of signalling it.
        ...(entry.type === 'appMenuItem' ? {} : {onPress: press}),
        // The union has a required shape per type and this crossed a channel, so
        // the app's word is taken for it: a malformed entry fails to render rather
        // than corrupting anything.
    } as unknown as Extension;
}

/**
 * Registers an app's declarations: the config fetched from its own endpoint at boot, which is why its
 * menu entry and panes exist before the frame has ever been opened. They are never dropped when the app
 * closes -- each one carries a visibility rule, so leaving the app's screen is what hides them.
 * Re-registering replaces the set.
 */
export function registerContributions(appId: string, entries: Contributed[]) {
    registered.get(appId)?.();
    registered.delete(appId);
    if (!entries.length) return;

    registered.set(appId, registerExtension(...entries.map((entry) => rehydrate(appId, entry))));
}

/**
 * The channel path, for anything an app can only know at runtime. Layout
 * belongs in the config above: sending it here re-registers the whole set on
 * every change, which re-renders every slot that reads the registry.
 */
export function watchContributions() {
    return subscribe((appId: string, message: Message) => {
        if (message.event !== CONTRIBUTE) return;
        registerContributions(appId, (Array.isArray(message.data) ? message.data : []) as Contributed[]);
    });
}

// Core's `storeApps` hands each external app's declared contributions to this.
setContributionsHandler((appId, entries) => registerContributions(appId, entries as Contributed[]));
