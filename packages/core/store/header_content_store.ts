import {BehaviorSubject, type Observable} from 'rxjs';
import type {ReactNode} from 'react';
import type {AppTopBarAction} from '@plaatfm/core/types/components/app_top_bar';

/**
 * The running screen's header content, published by AppWrapper and read by
 * the extensions it registers.
 *
 * The header lives in the window's toolbar view, outside the screen's own
 * subtree, so a screen cannot render it directly -- registering an extension
 * is what puts it there. But the registration must not depend on the content:
 * registering emits on the extension state, and a screen subscribed to it
 * (`useExtensionPoint`) re-renders, builds fresh content, and registers again,
 * which is React's "Maximum update depth exceeded". Publishing through this
 * store keeps the registration constant while the content stays live.
 */
export type HeaderContent = {
    resourceName?: string;
    subtitle?: string;
    tools?: ReactNode;
    mainActions: AppTopBarAction[];
    menuActions: AppTopBarAction[];
};

const DEFAULT_STATE: HeaderContent = {mainActions: [], menuActions: []};

const subject = new BehaviorSubject<HeaderContent>(DEFAULT_STATE);

export const observeHeaderContent = (): Observable<HeaderContent> => subject.asObservable();

export const getHeaderContent = () => subject.value;

export function setHeaderContent(content: HeaderContent) {
    subject.next(content);
}
