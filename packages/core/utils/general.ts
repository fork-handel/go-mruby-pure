// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/**
 * Intl-shaped formatter. This app has no translation catalog yet, so a
 * descriptor's `defaultMessage` is the message for every locale.
 */
export function getIntlShape(locale = 'en') {
    return {
        locale,
        formatMessage: (descriptor: {defaultMessage?: string; id?: string}) =>
            descriptor.defaultMessage ?? descriptor.id ?? '',
    };
}
