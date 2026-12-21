import type {ReactNode} from 'react';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwNavigationView, {type AdwNavigationPage} from '@plaatfm/ui/AdwNavigationView';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwWindowTitle from '@plaatfm/ui/AdwWindowTitle';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import GtkButton from '@plaatfm/ui/GtkButton';
import {cn} from '@plaatfm/ui/cn';

/**
 * The admin-settings equivalent of files/SideBar.tsx's panel host (the same
 * toolbar view inside the utility pane AppTemplate.tsx puts it in, the same
 * root panel and drill-down) — kept as its own small component rather than genericizing
 * files/SideBar.tsx, since that component's `resources`/`renderInfo` are
 * typed to the file browser's `Resource` and every one of its 11 call sites
 * relies on that default `FileInfo` header. Users/Groups/Spaces admin views
 * each assemble their own panel array and pass their own header, the same
 * way Vue's AppTemplate.vue's `sideBarHeader` slot works per view.
 */
export type AdminSideBarPanel = {
    id: string;
    label: string;
    icon?: IconName;
    /** See SideBar.tsx: a root panel is stacked on the first page. */
    isRoot?: boolean;
    render: () => ReactNode;
};

export default function AdminSideBar({
    header,
    panels,
    activePanelId,
    onSelectPanel,
    onClose,
}: {
    /** AppTemplate.vue's `#sideBarHeader` slot content — an avatar + name, or nothing. */
    header?: ReactNode;
    panels: AdminSideBarPanel[];
    activePanelId?: string;
    onSelectPanel?: (id: string) => void;
    onClose?: () => void;
}) {
    const roots = panels.filter((panel) => panel.isRoot);
    const subs = panels.filter((panel) => !panel.isRoot);
    const open = subs.find((panel) => panel.id === activePanelId);

    const root: AdwNavigationPage = {
        tag: 'root',
        title: <GtkBox className={cn('min-w-0 flex-1')}>{header}</GtkBox>,
        content: (
            <GtkBox className={cn('gap-4 py-2')}>
                {roots.map((panel) => (
                    <GtkBox key={panel.id}>{panel.render()}</GtkBox>
                ))}

                {subs.length ? (
                    <AdwPreferencesGroup>
                        {subs.map((panel) => (
                            <AdwActionRow
                                key={panel.id}
                                testID={panel.label}
                                accessibilityLabel={panel.label}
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
              content: <GtkBox className={cn('py-2')}>{open.render()}</GtkBox>,
          }
        : null;

    return (
        <AdwNavigationView
            stack={page ? [root, page] : [root]}
            onPop={() => onSelectPanel?.(roots[0]?.id ?? '')}
            end={
                onClose ? (
                    <GtkButton
                        accessibilityRole='button'
                        onPress={onClose}
                        accessibilityLabel='Close sidebar'
                        className={cn('h-[34px] w-[34px] items-center justify-center', '')}
                    >
                        <GtkImage name='x' size={16} className={cn('')} />
                    </GtkButton>
                ) : null
            }
        />
    );
}
