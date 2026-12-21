import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/** web-app-files/src/components/SideBar/Shares/Collaborators/ContextMenuItem.vue */
export type EditOption = {
    title: string;
    icon: IconName;
    destructive?: boolean;
    onPress: () => void;
};

export default function ContextMenuItem({option}: {option: EditOption}) {
    return (
        <GtkButton
            accessibilityRole='button'
            onPress={option.onPress}
            className='w-full flex-row items-center gap-2 px-2 py-2'
        >
            <GtkImage name={option.icon} className={option.destructive ? '' : ''} />
            <GtkLabel className={`text-sm ${option.destructive ? '' : ''}`}>{option.title}</GtkLabel>
        </GtkButton>
    );
}
