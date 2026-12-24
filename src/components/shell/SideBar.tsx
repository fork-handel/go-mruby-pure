import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {PanelNodes} from '@/components/shell/sidebar/nodes';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AdwNavigationView, {type AdwNavigationPage} from '@plaatfm/ui/AdwNavigationView';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwWindowTitle from '@plaatfm/ui/AdwWindowTitle';
import FileInfo from '@/screens/logged_in/files/sidebar/FileInfo';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import {cn} from '@plaatfm/ui/cn';

export type SideBarPanel = {
    id: string;
    label: string;
    /** The icon on the row that opens it; a root panel never shows one. */
    icon?: IconName;
    /**
     * SideBarPanels.vue's `isRoot`: a root panel is stacked on the first page,
     * anything else is a page you open from the list beneath them.
     */
    isRoot?: boolean;
    render: () => React.ReactNode;
    /**
     * The same panel as nodes, for the GTK shell -- React cannot cross the
     * bridge, so a panel that wants to appear there describes itself twice.
     */
    nodes?: () => PanelNodes;
};

/**
 * The details panel's contents, as web-pkg's SideBarPanels.vue has them: the
 * root panels stacked on the first page, the rest reached by a row that opens
 * them. Not a switcher -- Shares, Versions and the others are destinations.
 *
 * Where the pane sits, how wide it is and what a narrow window does to it all
 * belong to the utility pane around it (DetailsPane.tsx).
 */
import {logDebug} from '@plaatfm/core/utils/log';

export default function SideBar({
    resources,
    panels,
    activePanelId,
    onSelectPanel,
    renderInfo,
    loading = false,
}: {
    resources: Resource[];
    panels: SideBarPanel[];
    activePanelId?: string;
    /** SideBarPanels.vue's `loading`: an overlay over whichever panel is up. */
    loading?: boolean;
    onSelectPanel?: (id: string) => void;
    renderInfo?: (resource: Resource) => React.ReactNode;
}) {
    logDebug('SideBar: rendering', resources.length, panels.length, activePanelId);
    const roots = panels.filter((panel) => panel.isRoot);
    const subs = panels.filter((panel) => !panel.isRoot);
    const open = subs.find((panel) => panel.id === activePanelId);
    const single = resources.length === 1 ? resources[0] : null;

    const info = single ? (
        <GtkBox className={cn('min-w-0 flex-1')}>
            {renderInfo ? renderInfo(single) : <FileInfo resource={single} />}
        </GtkBox>
    ) : (
        <AdwWindowTitle title={resources.length > 1 ? `${resources.length} items selected` : 'No selection'} />
    );

    const fill = roots.length === 1 && subs.length === 0;

    const root: AdwNavigationPage = {
        tag: 'root',
        title: info,
        content: (
            <GtkBox className={cn('gap-4 py-2', fill && 'min-h-full flex-1')}>
                {roots.map((panel, index) => (
                    <GtkBox
                        key={panel.id}
                        testID={panel.label}
                        // SideBarPanels.vue's `multi-root-panel-separator`.
                        className={cn(fill && 'flex-1', index > 0 ? 'mt-4 border-t pt-2' : undefined)}
                    >
                        {panel.render()}
                    </GtkBox>
                ))}

                {subs.length ? (
                    <AdwPreferencesGroup>
                        {subs.map((panel) => (
                            <AdwActionRow
                                key={panel.id}
                                testID={panel.label}
                                title={panel.label}
                                onPress={() => onSelectPanel?.(panel.id)}
                                prefix={panel.icon ? <GtkImage name={panel.icon} size={16} className={cn('')} /> : null}
                                suffix={<GtkImage name='chevron-right' size={16} className={cn('')} />}
                            />
                        ))}
                    </AdwPreferencesGroup>
                ) : null}
            </GtkBox>
        ),
    };

    const page: AdwNavigationPage | null = open
        ? {
              tag: open.id,
              title: <AdwWindowTitle title={open.label} />,
              content: (
                  <GtkBox testID={open.label} className={cn('py-2')}>
                      {open.render()}
                  </GtkBox>
              ),
          }
        : null;

    logDebug('SideBar: rendering view', roots.length, subs.length, Boolean(page));
    return (
        <GtkBox className={cn('min-h-0 flex-1')}>
            <AdwNavigationView
                stack={page ? [root, page] : [root]}
                onPop={() => onSelectPanel?.(roots[0]?.id ?? 'details')}
            />

            {loading ? (
                <GtkBox className={cn('absolute inset-0 z-10 items-center justify-center')}>
                    <AdwSpinner />
                </GtkBox>
            ) : null}
        </GtkBox>
    );
}
