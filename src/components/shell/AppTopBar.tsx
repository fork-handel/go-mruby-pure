import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import GtkMenuButton from '@plaatfm/ui/GtkMenuButton';
import GtkModelButton from '@plaatfm/ui/GtkModelButton';
import GtkPopoverMenu from '@plaatfm/ui/GtkPopoverMenu';
import GtkSeparator from '@plaatfm/ui/GtkSeparator';
import {useAnchor} from '@plaatfm/ui/Popover';
import {cn} from '@plaatfm/ui/cn';

export type AppTopBarAction = {id: string; label: string; icon: IconName; onPress: () => void};

/**
 * Port of web-pkg/src/components/AppTopBar.vue, as the viewer artboard draws
 * it: the open file's tools, in the header bar's end slot. The name sits in
 * the title slot as an AdwWindowTitle, and closing is the bar's back button,
 * so neither is in here.
 *
 * The host resolves its own action point (the preview app reads
 * `app.preview.toolbar-actions`) and passes the result in, so `mainActions`
 * and `menuActions` are flat `{id, label, icon, onPress}`. `autoSaveLabel`,
 * which web takes from `useConfigStore().options.editor`, is a ready-made
 * string — omit it to hide the indicator.
 */
export default function AppTopBar({
    mainActions = [],
    menuActions = [],
    autoSaveLabel,
}: {
    mainActions?: AppTopBarAction[];
    menuActions?: AppTopBarAction[];
    /** e.g. "Autosave (every 30 seconds)" — shown when the editor autosaves. */
    autoSaveLabel?: string;
}) {
    const menu = useAnchor();

    return (
        <GtkBox className={cn('flex-row items-center gap-0.5')}>
            {autoSaveLabel ? (
                <GtkImage
                    name='refresh-cw'
                    size={17}
                    accessibilityLabel={autoSaveLabel}
                    className={cn('hidden sm:flex')}
                />
            ) : null}

            {mainActions.map((action) => (
                <GtkButton
                    key={action.id}
                    accessibilityRole='button'
                    accessibilityLabel={action.label}
                    onPress={action.onPress}
                    className={cn('size-[34px] items-center justify-center', '')}
                >
                    <GtkImage name={action.icon} size={17} className={cn('')} />
                </GtkButton>
            ))}

            {mainActions.length && menuActions.length ? (
                <GtkSeparator orientation='vertical' className={cn('mx-[5px] h-5 self-center')} />
            ) : null}

            {menuActions.length ? (
                <GtkBox ref={menu.ref} collapsable={false}>
                    <GtkMenuButton
                        icon='ellipsis-vertical'
                        open={!!menu.anchor}
                        accessibilityLabel='Show context menu'
                        onPress={menu.open}
                    />
                    <GtkPopoverMenu anchor={menu.anchor} onClose={menu.close}>
                        {menuActions.map((action) => (
                            <GtkModelButton
                                key={action.id}
                                label={action.label}
                                icon={action.icon}
                                onPress={() => {
                                    menu.close();
                                    action.onPress();
                                }}
                            />
                        ))}
                    </GtkPopoverMenu>
                </GtkBox>
            ) : null}
        </GtkBox>
    );
}
