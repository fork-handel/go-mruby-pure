import type {ReactNode} from 'react';

import {Notice} from './Notice';

interface FrameProps {
    ended: boolean;
    children: ReactNode;
}

/** The app is the whole page. */
export function Frame({ended, children}: FrameProps) {
    if (ended) return <Notice title='Document closed' />;
    return <>{children}</>;
}
