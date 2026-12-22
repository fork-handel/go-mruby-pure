/** OCS capabilities + notifications types (ported from deleted src/api/old/ocs.ts). */

import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

export type Notification = {
    notification_id: string;
    app: string;
    user: string;
    datetime: string;
    subject: string;
    subjectRich?: string;
    subjectRichParameters?: Record<string, NotificationRichParam>;
    message?: string;
    messageRich?: string;
    messageRichParameters?: Record<string, NotificationRichParam>;
    object_type?: string;
    object_id?: string;
    link?: string;
    actions?: NotificationAction[];
};

/** One button a notification can carry (e.g. "Accept"/"Decline" on a share invite). */
export type NotificationAction = {
    label: string;
    link: string;
    type: string;
    primary?: boolean;
};

/** A rich-text placeholder's value, e.g. `{user}` -> messageRichParameters.user.displayname. */
export type NotificationRichParam = {id?: string; name?: string; displayname?: string};

export type Capabilities = {
    core?: {
        /** Gates VersionCheck.vue / VersionCheck.tsx. */
        'check-for-updates'?: boolean;
    };
    files?: {
        favorites?: boolean;
        tags?: boolean;
        /** Resumable uploads. `max_chunk_size: 0` means the server wants one chunk. */
        tus_support?: {
            version?: string;
            resumable?: string;
            /** Comma-separated, e.g. "creation,creation-with-upload". */
            extension?: string;
            max_chunk_size?: number;
            /** The server announces this as an empty string when off. */
            http_method_override?: boolean | string;
        };
        permanent_deletion?: boolean;
        privateLinks?: boolean;
        archivers?: {
            enabled: boolean;
            version: string;
            formats: string[];
            /** Relative or absolute download endpoint. */
            archiver_url?: string;
            max_size?: string;
        }[];
    };
    files_sharing?: {
        api_enabled?: boolean;
        public?: {enabled?: boolean; expire_date?: {enabled: boolean; days: number}};
        can_rename?: boolean;
        search_min_length?: number;
    };
    spaces?: {enabled?: boolean; projects?: boolean; max_quota?: number};
    [key: string]: unknown;
};

/** `ocs.data.version`, which the General admin page shows. */
export type ServerVersion = {
    major?: number;
    minor?: number;
    micro?: number;
    string?: string;
    edition?: string;
    product?: string;
    productversion?: string;
};

export interface ClientOcsMix {
    getCapabilities: () => Promise<{capabilities: Capabilities; version: ServerVersion}>;
    getNotifications: () => Promise<Notification[]>;
    deleteNotifications: (ids: string[]) => Promise<any>;
    runNotificationAction: (action: NotificationAction) => Promise<any>;
}

const ClientOcs = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getCapabilities = async () => {
            const res = await this.get<{ocs: {data: {capabilities: Capabilities; version: ServerVersion}}}>(
                this.getOcsUrl('/v1.php/cloud/capabilities?format=json'),
            );
            const payload = res?.ocs?.data;
            return {capabilities: payload?.capabilities ?? {}, version: payload?.version ?? {}};
        };

        getNotifications = async () => {
            const res = await this.get<{ocs: {data: Notification[]}}>(
                this.getOcsUrl('/v2.php/apps/notifications/api/v1/notifications?format=json'),
            );
            return res?.ocs?.data ?? [];
        };

        /** Deletes (marks read) one or more notifications. */
        deleteNotifications = async (ids: string[]) => {
            return this.doFetch(this.getOcsUrl('/v2.php/apps/notifications/api/v1/notifications?format=json'), {
                method: 'delete',
                body: {ids},
            });
        };

        /** Runs one of a notification's own actions (accept/decline a share, …) via its link + verb. */
        runNotificationAction = async (action: NotificationAction) => {
            return this.doFetch(action.link, {method: action.type});
        };
    };

export default ClientOcs;
