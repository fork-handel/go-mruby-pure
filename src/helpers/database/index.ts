// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Ported from mattermost-mobile app/helpers/database/index.ts (sanitizeLikeString).
// Uses native Unicode regex instead of xregexp (equivalent for \p{L}\p{Nd}).

const sqliteLikeStringRegex = /[^\p{L}\p{Nd}]/gu;
export const sanitizeLikeString = (value: string) => value.replace(sqliteLikeStringRegex, '_');
