import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import {cn} from '@plaatfm/ui/cn';

export type SpaceAction = {
    id: string;
    label: string;
    icon?: IconName;
    destructive?: boolean;
    onPress: () => void;
};

/**
 * components/Spaces/SideBar/ActionsPanel.vue: what can be done to the
 * selected space, as a boxed list. The caller resolves the actions point and
 * filters it against the space, so the list arrives as a plain prop.
 */
export default function ActionsPanel({actions}: {actions: SpaceAction[]}) {
    return (
        <AdwPreferencesGroup>
            {actions.map((action) => (
                <AdwActionRow
                    key={action.id}
                    title={action.label}
                    destructive={action.destructive}
                    onPress={action.onPress}
                    prefix={<GtkImage name={action.icon ?? 'dot'} size={16} className={cn('')} />}
                />
            ))}
        </AdwPreferencesGroup>
    );
}
