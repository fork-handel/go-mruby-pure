// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

export const logWarning = (...args: unknown[]) => {
    console.warn(...args);
};

export const logError = (...args: unknown[]) => {
    console.error(...args);
};

export const logDebug = (...args: unknown[]) => {
    console.debug(...args);
};

export const logInfo = (...args: unknown[]) => {
    console.log(...args);
};
