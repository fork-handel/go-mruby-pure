import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** The create button as the contacts and tasks apps describe theirs. */
export default function NewButton({label, onPress, testID}: {label: string; onPress: () => void; testID?: string}) {
    return (
        <GtkButton
            testID={testID}
            accessibilityRole='button'
            accessibilityLabel={label}
            onPress={onPress}
            className='h-8 flex-row items-center gap-[7px] pl-2.5 pr-3'
        >
            <GtkImage name='plus' size={16} className='' />
            <GtkLabel className=''>{label}</GtkLabel>
        </GtkButton>
    );
}
