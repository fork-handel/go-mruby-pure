import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';

import type {AvailableScreens} from '@plaatfm/core/types/screens/navigation';

/**
 * The app's only modal system: every modal is the `app/dialog.tsx` route,
 * presented with `presentation: "transparentModal"`. That keeps the previous
 * route visible behind it and gives real back-button / swipe-down / Escape
 * dismissal on all three platforms plus a URL on web — none of which a
 * react-native `<Modal>` provides. (`Alert.prompt` is iOS-only and
 * react-native-web's `Alert` is a no-op stub, so Alert can't cover this
 * either.)
 *
 * The route needs to hand a value back to an awaiting caller, which the router
 * has no API for — so the pending request lives here and the route resolves it.
 */

/** What `showAlert` puts in a ConfirmDialog. */
export type AlertRequest = {
    heading: string;
    body?: string;
    confirmLabel: string;
    destructive?: boolean;
};

type Request = {
    id: number;
    /** prompt/confirm: the route renders its own title + optional input. */
    title: string;
    input: boolean;
    initial: string;
    /** showAlert: the route renders a ConfirmDialog from this. */
    alert: AlertRequest | null;
    resolve: (value: unknown) => void;
};

// Deliberately not a valtio proxy: `resolve` is a function, which valtio's
// readonly snapshots would deep-freeze. Nothing needs to subscribe — the
// request is set before the push, and never changes while that route
// instance is mounted.
let pending: Request | null = null;
let nextId = 1;

/** What the route should render, or null for a stray visit to /dialog. */
export const currentRequest = () => pending;

function open(fields: Omit<Request, 'id' | 'resolve'>) {
    return new Promise<unknown>((resolve) => {
        settle(pending?.id, null); // a modal opened over another one cancels it
        pending = {id: nextId++, ...fields, resolve};
        navigateToScreen(Screens.DIALOG);
    });
}

/**
 * Resolves request `id`, if it is still the pending one. Idempotent, and a
 * no-op for a stale id: a modal that opened a second modal unmounts while the
 * second is still open, and its unmount must not cancel the newer request.
 */
export function settle(id: number | undefined, value: unknown) {
    if (id === undefined || pending?.id !== id) return;
    const {resolve} = pending;
    pending = null;
    resolve(value);
}

const pendingDialogRoutes = new Map<number, (value: unknown) => void>();
let nextDialogRouteId = 1;

/**
 * Opens a dedicated dialog route (see DIALOG_ROUTES) and resolves with the
 * value its route settles it with, or null when dismissed without settling
 * (the route settles null on unmount). Only serialisable props may travel
 * in `props`; the route re-reads any entities from their ids.
 */
export function openDialogRoute<T>(screen: AvailableScreens, props?: Record<string, unknown>): Promise<T | null> {
    const id = nextDialogRouteId++;
    return new Promise<T | null>((resolve) => {
        pendingDialogRoutes.set(id, resolve as (value: unknown) => void);
        if (!navigateToScreen(screen, {...props, dialogRequestId: id})) {
            settleDialogRoute(id, null);
        }
    });
}

/** Settles an openDialogRoute promise. Idempotent; no-op for stale ids. */
export function settleDialogRoute(id: number | undefined, value: unknown) {
    if (id == null) return;
    const resolve = pendingDialogRoutes.get(id);
    if (!resolve) return;
    pendingDialogRoutes.delete(id);
    resolve(value ?? null);
}

/** Puts a confirmation up and answers whether the confirm button was chosen. */
export async function showAlert(alert: AlertRequest) {
    return (await open({title: '', input: false, initial: '', alert})) !== null;
}

export const prompt = (title: string, initial = '') =>
    open({title, input: true, initial, alert: null}) as Promise<string | null>;

export const confirm = async (title: string) => (await open({title, input: false, initial: '', alert: null})) !== null;
