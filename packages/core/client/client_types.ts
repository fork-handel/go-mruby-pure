import type {ClientHeaders, RequestOptions} from '@plaatfm/core/client/network_client';

export type BaseRequestGroupLabel =
    | 'Login'
    | 'Cold Start'
    | 'Notification'
    | 'DeepLink'
    | 'WebSocket Reconnect'
    | 'Server Switch'
    | 'Database Recovery';

export type RequestGroupLabel = BaseRequestGroupLabel | `${BaseRequestGroupLabel} Deferred`;

export type ClientOptions = RequestOptions & {
    method?: string;
    groupLabel?: RequestGroupLabel;
    noRetry?: boolean;
};

export type Constructor<T = {}> = new (...args: any[]) => T;

export type {ClientHeaders, RequestOptions};
