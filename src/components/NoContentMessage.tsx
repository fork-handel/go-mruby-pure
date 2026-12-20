import type {ReactNode} from 'react';
import AdwStatusPage from '@/components/adw/AdwStatusPage';
import {type IconName} from '@/components/adw/GtkImage';

/**
 * NoContentMessage.vue: a centred empty state. Every one of these in the app
 * is an AdwStatusPage -- this keeps the Vue-shaped prop names its callers
 * already use and hands them straight over.
 *
 * `imgSrc` (an illustration asset with an oc-image/InlineSvg host) is
 * dropped; this app has no bundled illustration set yet.
 */
export default function NoContentMessage({
    icon = 'file-text',
    message,
    callToAction,
    children,
}: {
    icon?: IconName;
    message: ReactNode;
    callToAction?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <AdwStatusPage
            icon={icon}
            title={message}
            description={typeof callToAction === 'string' ? callToAction : undefined}
        >
            {typeof callToAction === 'string' ? children : callToAction}
        </AdwStatusPage>
    );
}
