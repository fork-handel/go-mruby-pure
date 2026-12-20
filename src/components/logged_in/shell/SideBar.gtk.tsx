import {useEffect, useRef} from 'react';
import type {Resource} from '@/api/rest/webdav';
import type {PanelNodes} from '@/components/logged_in/shell/sidebar/nodes';
import {icon, node} from '@/components/logged_in/shell/sidebar/nodes';
import type {IconName} from '@/components/adw/GtkImage';
import type {FlatNode} from '@/extension-system/external-iframe/flatten';

export type SideBarPanel = {
    id: string;
    label: string;
    icon?: IconName;
    isRoot?: boolean;
    render: () => React.ReactNode;
    /**
     * The same panel as nodes, for the GTK shell -- React cannot cross the
     * bridge, so a panel that wants to appear there describes itself twice.
     */
    nodes?: () => PanelNodes;
};

type DetailsModel = {
    /** The pane's own header: what is selected. */
    title: string;
    subtitle: string;
    /** The root page: the root panels, then the rows that open the others. */
    nodes: FlatNode[];
    /** The page a row opened, which the shell pushes onto its navigation view. */
    page: {id: string; title: string; nodes: FlatNode[]} | null;
};

/** SideBarPanels.vue's panel list: icon, name, and the arrow that says it opens. */
const navigation = (panels: SideBarPanel[]) =>
    node(
        'AdwPreferencesGroup',
        {},
        {
            children: panels.map((panel) =>
                node(
                    'AdwActionRow',
                    {title: panel.label},
                    {
                        prefix: panel.icon ? [icon(panel.icon)] : [],
                        suffix: [icon('chevron-right')],
                    },
                    {onPress: `panel:${panel.id}`},
                ),
            ),
        },
    );

function post(model: DetailsModel) {
    (
        globalThis as {webkit?: {messageHandlers?: Record<string, {postMessage(m: string): void}>}}
    ).webkit?.messageHandlers?.plaatDetails?.postMessage(JSON.stringify(model));
}

/**
 * The details pane for the GTK shell, which draws it as the end-positioned
 * split view's own pane -- so this renders nothing and only publishes what the
 * pane should contain, taking back the id of whatever was activated.
 *
 * Every panel's contents come from the panel itself (SideBarPanel.nodes, built
 * in files/components/sidebar/panels.ts), so the pane shows the same Shares,
 * Actions, Versions and Activities as the web build rather than empty pages.
 */
export default function SideBar({
    resources,
    panels,
    activePanelId,
    onSelectPanel,
}: {
    resources: Resource[];
    panels: SideBarPanel[];
    activePanelId?: string;
    onSelectPanel?: (id: string) => void;
    renderInfo?: (resource: Resource) => React.ReactNode;
}) {
    const roots = panels.filter((panel) => panel.isRoot);
    const subs = panels.filter((panel) => !panel.isRoot);
    const open = subs.find((panel) => panel.id === activePanelId);
    const single = resources.length === 1 ? resources[0] : null;

    const root = roots.map((panel) => panel.nodes?.()).filter((built) => !!built);
    const page = open?.nodes?.();

    const model: DetailsModel = {
        title: single ? single.name : resources.length > 1 ? `${resources.length} items selected` : 'No selection',
        subtitle: '',
        nodes: [...root.flatMap((built) => built.nodes), ...(subs.length ? [navigation(subs)] : [])],
        page: open ? {id: open.id, title: open.label, nodes: page?.nodes ?? []} : null,
    };

    const wire = JSON.stringify(model);
    useEffect(() => post(JSON.parse(wire) as DetailsModel), [wire]);

    // What the ids in those nodes run. Rebuilt with the model, because a row's
    // callback closes over the share or version it was built from.
    const handlers = useRef<{
        select?: (id: string) => void;
        root: string;
        nodes: Map<string, (value?: unknown) => void>;
    }>({root: 'details', nodes: new Map()});

    handlers.current = {
        select: onSelectPanel,
        root: roots[0]?.id ?? 'details',
        nodes: new Map([...root.flatMap((built) => [...built.handlers]), ...(page ? [...page.handlers] : [])]),
    };

    useEffect(() => {
        const invoke = (id: string, value?: unknown) => {
            // A row inside a panel: its callback never left this side.
            if (handlers.current.nodes.has(id)) return handlers.current.nodes.get(id)?.(value);

            // "panel:" with no id is the shell's back button: the page popped.
            if (!id.startsWith('panel:')) return;
            const panel = id.slice(6);
            handlers.current.select?.(panel || handlers.current.root);
        };

        (globalThis as {__plaatDetails?: {invoke(id: string, value?: unknown): void}}).__plaatDetails = {invoke};
        return () => {
            delete (globalThis as {__plaatDetails?: unknown}).__plaatDetails;
        };
    }, []);

    return null;
}
