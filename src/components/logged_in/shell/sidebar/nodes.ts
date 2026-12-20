import type {FlatNode} from '@/extension-system/external-iframe/flatten';
import type {IconName} from '@/components/adw/GtkImage';

/**
 * Node builders for the details pane's GTK form.
 *
 * The panels are React and cannot cross the bridge, so each one also describes
 * itself as nodes (SideBarPanel.nodes) and the shell builds real widgets from
 * them. These are the pieces every panel is made of, so a panel's node form
 * reads like its JSX rather than like a serialiser.
 */
/** A panel's GTK form: the nodes, and what the ids inside them run. */
export type PanelNodes = {
    nodes: FlatNode[];
    handlers: Map<string, (value?: unknown) => void>;
};

export const node = (
    component: string,
    props: Record<string, unknown> = {},
    children: Record<string, FlatNode[]> = {},
    actions: Record<string, string> = {},
): FlatNode => ({component, props, actions, children});

export const label = (text: string) => node('GtkLabel', {children: text});

export const icon = (name: IconName, size = 16) => node('GtkImage', {name, size});

export const group = (title: string, rows: FlatNode[]) =>
    node('AdwPreferencesGroup', title ? {title} : {}, {children: rows});

/** A property: its name, and its value dimmed at the end of the row. */
export const property = (title: string, value: string) => node('AdwActionRow', {title}, {suffix: [label(value)]});

export const properties = (title: string, rows: [string, string][]) =>
    group(
        title,
        rows.map(([name, value]) => property(name, value)),
    );

/**
 * An empty panel. The web side settled on AdwStatusPage for every "nothing
 * here" state, so the shell gets the same widget rather than a dimmed label.
 */
export const status = (iconName: IconName, title: string, description?: string) =>
    node('AdwStatusPage', {icon: iconName, title, ...(description ? {description} : {})});

/** A row that runs something: the handler id goes back over the bridge. */
export const actionRow = (
    title: string,
    handlerId: string,
    options: {subtitle?: string; icon?: IconName; suffix?: string} = {},
) =>
    node(
        'AdwActionRow',
        {title, ...(options.subtitle ? {subtitle: options.subtitle} : {})},
        {
            prefix: options.icon ? [icon(options.icon)] : [],
            suffix: options.suffix ? [label(options.suffix)] : [],
        },
        {onPress: handlerId},
    );

/**
 * Builds a panel's nodes with somewhere to put the callbacks. `on` mints the
 * id a node carries and keeps the function on this side, which is the whole
 * arrangement the bridge needs: Ruby sends back an id, never a function.
 */
export function panelNodes(build: (on: (run: (value?: unknown) => void) => string) => FlatNode[]): PanelNodes {
    const handlers = new Map<string, (value?: unknown) => void>();
    let next = 0;

    const on = (run: (value?: unknown) => void) => {
        const id = `node:${next++}`;
        handlers.set(id, run);
        return id;
    };

    return {nodes: build(on), handlers};
}
