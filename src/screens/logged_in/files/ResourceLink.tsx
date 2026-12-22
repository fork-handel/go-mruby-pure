import type {ReactNode} from 'react';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Ported from web-pkg/src/components/FilesList/ResourceLink.vue: the
 * pressable wrapper around a resource's icon+name that navigates on tap.
 *
 * Vue distinguishes a `router-link` (real navigation) from a raw `oc-button`
 * (emits a `click` event instead, e.g. for a disabled space) and falls back to
 * a plain `<span>` when `isResourceClickable` is false. RN has no separate
 * link/button element, so both cases collapse to one Pressable calling
 * `onPress`; only the "not clickable" fallback (a resource this list allows to
 * render but not act on, e.g. a disabled space) keeps the plain-View branch.
 */
export default function ResourceLink({
    resource,
    clickable = true,
    onPress,
    children,
}: {
    resource: Resource;
    /** ResourceLink.vue's `isResourceClickable` prop. */
    clickable?: boolean;
    onPress: () => void;
    children: ReactNode;
}) {
    if (!clickable) {
        return <GtkBox className='max-w-full flex-row items-center'>{children}</GtkBox>;
    }

    return (
        <GtkButton
            accessibilityRole='button'
            accessibilityLabel={resource.name}
            onPress={onPress}
            className='max-w-full flex-row items-center'
        >
            {children}
        </GtkButton>
    );
}
