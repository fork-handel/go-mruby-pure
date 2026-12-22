import {APP_RUNTIME_SNACKBARS} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import GtkBox from '@plaatfm/ui/GtkBox';

/**
 * Fixed bar for extension-contributed runtime snackbars. Transient app
 * messages/toasts are not rendered here: ToastHost floats them over the
 * content instead.
 */
export default function MessageBar() {
    const {customComponent: contributed} = useExtensionPoint(APP_RUNTIME_SNACKBARS);

    if (!contributed.length) return null;

    return (
        <GtkBox className='gap-2 p-2'>
            {contributed.map(({id, render: Render}) => (
                <Render key={id} />
            ))}
        </GtkBox>
    );
}
