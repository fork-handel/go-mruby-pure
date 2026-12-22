import {APP_RUNTIME_GLOBAL_PROGRESS_BAR} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import GtkBox from '@plaatfm/ui/GtkBox';

/**
 * Port of web-pkg/src/components/LoadingIndicator.vue: a thin progress bar
 * pinned under the app bar while a background operation runs.
 *
 * The Vue version reads a global `useLoadingService()` store via an event bus.
 * There is no such store here, so this takes its state via props instead —
 * the caller (wherever a global loading concept gets added) drives it.
 */
export default function LoadingIndicator({
    loading,
    /** 0-100, or undefined/null for an indeterminate bar. */
    progress,
}: {
    loading: boolean;
    progress?: number | null;
}) {
    const indeterminate = progress === undefined || progress === null;

    // `app.runtime.global-progress-bar` is a `multiple: false` point: a
    // contributed bar replaces the built-in one rather than stacking with it.
    const {customComponent} = useExtensionPoint(APP_RUNTIME_GLOBAL_PROGRESS_BAR);
    const [contributed] = customComponent;
    if (contributed) {
        const Contributed = contributed.render;
        return <Contributed />;
    }

    if (!loading) return null;

    return (
        <GtkBox className='h-1 w-full overflow-hidden'>
            <GtkBox
                className={`h-full ${indeterminate ? 'w-1/3' : ''}`}
                style={indeterminate ? undefined : {width: `${Math.max(0, Math.min(100, progress))}%`}}
            />
        </GtkBox>
    );
}
