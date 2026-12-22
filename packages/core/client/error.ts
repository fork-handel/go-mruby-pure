import {cleanUrlForLogging} from '@plaatfm/core/utils/url';

export type ClientErrorIntl = {
    id: string;
    defaultMessage: string;
};

export type ClientErrorProps = {
    message: string;
    url: string;
    intl?: ClientErrorIntl;
    server_error_id?: string;
    status_code?: number;
    details?: unknown;
    headers?: Record<string, string>;
};

type StatusError = Error & {status?: number; status_code?: number; body?: string};

export default class ClientError extends Error {
    url: string;
    intl?: ClientErrorIntl;
    server_error_id?: string;
    status_code?: number;
    details?: unknown;
    headers?: Record<string, string>;

    constructor(baseUrl: string, data: ClientErrorProps) {
        super(`${data.message}: ${cleanUrlForLogging(baseUrl, data.url)}`);

        this.message = data.message;
        this.url = data.url;
        this.intl = data.intl;
        this.server_error_id = data.server_error_id;
        this.status_code = data.status_code;
        this.details = data.details;
        this.headers = data.headers;

        Object.defineProperty(this, 'message', {enumerable: true});
    }
}

const statusOf = (e: unknown) => {
    if (!e || typeof e !== 'object') return undefined;
    const err = e as StatusError;
    return typeof err.status === 'number' ? err.status : err.status_code;
};

export const isApiError = (e: unknown): e is StatusError => statusOf(e) !== undefined;

export const isNotFound = (e: unknown) => statusOf(e) === 404;
export const isUnauthorized = (e: unknown) => statusOf(e) === 401;
export const isForbidden = (e: unknown) => statusOf(e) === 403;
export const isConflict = (e: unknown) => statusOf(e) === 409;
export const isPreconditionFailed = (e: unknown) => statusOf(e) === 412;
export const isQuotaExceeded = (e: unknown) => statusOf(e) === 507;

export function davErrorMessage(e: unknown) {
    if (!e || typeof e !== 'object') return undefined;
    const body = (e as StatusError).body;
    if (!body) return undefined;
    return body.match(/<s:message>([^<]*)<\/s:message>/)?.[1];
}

export function errorMessage(e: unknown) {
    return davErrorMessage(e) ?? (e instanceof Error ? e.message : String(e));
}
