// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

export const HEADER_AUTH = 'Authorization';
export const HEADER_ACCEPT = 'Accept';
export const HEADER_ACCEPT_LANGUAGE = 'Accept-Language';
// OpenCloud's proxy matches the auth scheme case-sensitively ("Bearer "), so
// send the canonical capitalization even though RFC 9110 makes it case-insensitive.
export const HEADER_BEARER = 'Bearer';
export const HEADER_CACHE_CONTROL = 'Cache-Control';
export const HEADER_REQUESTED_WITH = 'X-Requested-With';
export const HEADER_TOKEN = 'Token';
export const HEADER_USER_AGENT = 'User-Agent';
// Mattermost preauth (not used by plaat.fm, kept for MM-copied client compatibility).
export const HEADER_X_MATTERMOST_PREAUTH_SECRET = 'X-Mattermost-Preauth-Secret';
export const HEADER_X_CSRF_TOKEN = 'X-CSRF-Token';
export const HEADER_X_REJECT_REASON = 'X-Reject-Reason';
export const HEADER_X_VERSION_ID = 'X-Version-Id';
export const DEFAULT_LIMIT_BEFORE = 30;
export const DEFAULT_LIMIT_AFTER = 30;
export const PER_PAGE_DEFAULT = 60;
