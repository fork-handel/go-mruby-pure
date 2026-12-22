import type {Notification, NotificationAction} from '@plaatfm/core/client/rest/ocs';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {setNotifications, setNotificationsState} from '@plaatfm/core/store/notifications_store';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

const RICH_PARAMS = [
    ['user', 'displayname'],
    ['resource', 'name'],
    ['space', 'name'],
    ['virus', 'name'],
] as const;

function resolveMessage(notification: Notification) {
    if (!notification.messageRich || !notification.messageRichParameters) {
        return notification.message;
    }
    let message: string = notification.messageRich;
    for (const [key, attribute] of RICH_PARAMS) {
        if (!message.includes(`{${key}}`)) {
            continue;
        }
        const label = notification.messageRichParameters[key]?.[attribute];
        if (!label) {
            return notification.message;
        }
        message = message.replace(`{${key}}`, label);
    }
    return message;
}

export const fetchNotifications = async (serverUrl: string) => {
    if (!serverUrl) {
        return {error: 'no server'};
    }
    try {
        // The store is keyed by serverUrl, so a slower response for another
        // server writes to that server's state, never the active one's.
        setNotificationsState(serverUrl, {loading: true});

        const client = NetworkManager.getClient(serverUrl);
        const notifications = await client.getNotifications();

        const resolved = notifications
            .sort((a, b) => b.datetime.localeCompare(a.datetime))
            .map((n) => ({...n, message: resolveMessage(n)}));
        setNotifications(serverUrl, resolved);
        setNotificationsState(serverUrl, {loading: false});
        return {notifications: resolved};
    } catch (error) {
        setNotificationsState(serverUrl, {loading: false});
        logDebug('error on fetchNotifications', getFullErrorMessage(error));
        return {error};
    }
};

export const markNotificationsRead = async (serverUrl: string, ids: string[]) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.deleteNotifications(ids);
        return fetchNotifications(serverUrl);
    } catch (error) {
        logDebug('error on markNotificationsRead', getFullErrorMessage(error));
        return {error};
    }
};

export const runNotificationAction = async (serverUrl: string, action: NotificationAction) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.runNotificationAction(action);
        return fetchNotifications(serverUrl);
    } catch (error) {
        logDebug('error on runNotificationAction', getFullErrorMessage(error));
        return {error};
    }
};
