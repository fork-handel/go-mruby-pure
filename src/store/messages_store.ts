import {BehaviorSubject} from 'rxjs';

/**
 * Ported from web-pkg/src/composables/piniaStores/messages.ts (the `useMessages`
 * Pinia store). Trimmed to what MessageBar.tsx renders: no `errors`/`actions`,
 * those are web-only and unused on native.
 *
 * Category B (process-local, not server data): BehaviorSubject store, like
 * refs/mattermost-mobile/app/store/fetching_thread_store.ts.
 */
export type MessageStatus = 'passive' | 'primary' | 'success' | 'warning' | 'danger';

export type Message = {
    id: string;
    title: string;
    desc?: string;
    status?: MessageStatus;
    /** ms; 0 disables auto-dismiss. Mirrors OcNotificationMessage's `timeout` prop (default 5s). */
    timeout?: number;
};

export type MessagesState = Message[];

export const subject = new BehaviorSubject<MessagesState>([]);

export const getMessages = () => subject.value;

const DEFAULT_TIMEOUT = 5000;

function scheduleAutoDismiss(id: string, timeout: number) {
    if (!timeout) return;
    setTimeout(() => removeMessage(id), timeout);
}

export function showMessage(data: Omit<Message, 'id'>) {
    const message: Message = {timeout: DEFAULT_TIMEOUT, ...data, id: `${Date.now()}-${Math.random()}`};
    subject.next([...subject.value, message]);
    scheduleAutoDismiss(message.id, message.timeout ?? DEFAULT_TIMEOUT);
    return message;
}

export function showErrorMessage(data: Omit<Message, 'id' | 'status'>) {
    const message: Message = {
        status: 'danger',
        timeout: 0,
        ...data,
        id: `${Date.now()}-${Math.random()}`,
    };
    subject.next([...subject.value, message]);
    scheduleAutoDismiss(message.id, message.timeout ?? 0);
    return message;
}

export function removeMessage(id: string) {
    const index = subject.value.findIndex((m) => m.id === id);
    if (index === -1) return;
    const next = subject.value.slice();
    next.splice(index, 1);
    subject.next(next);
}
