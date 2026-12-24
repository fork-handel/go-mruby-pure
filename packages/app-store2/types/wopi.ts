export type Store = {
    appName: string;
    encoding: 'base64';
    lang: string;
    fileName: string;
    breadcrumbName: string;
    writable: boolean;
    lockFailure: string;
    /** The file, base64. */
    content: string;
    token: string;
    tokenTtl: number;
    uiDefaults: string;
    cssVariables: string;
    postMessageOrigin: string;
    /** The hosts that may embed the page, "host:*" each: the origins its messages are accepted from. */
    frameAncestors: string;
    info: {
        userCanNotWriteRelative: boolean;
        supportsUpdate: boolean;
        supportsRename: boolean;
        userCanRename: boolean;
        hideSaveOption: boolean;
        hidePrintOption: boolean;
        hideExportOption: boolean;
        disableCopy: boolean;
        userFriendlyName: string;
        userId: string;
        isAnonymousUser: boolean;
    };
};

/** What the app on top of the session supplies. */
export type Hooks = {
    /** The file as it is now. */
    getContent(): {content: string; encoding: 'utf8' | 'base64'};
    setStatus(text: string): void;
    /** The session turned read-only (the lock was lost). */
    readOnly(): void;
    /** The session ended; the app has nothing left to show. */
    ended(): void;
    focus?(): void;
    insertText?(text: string): void;
    selectedText?(): string;
};

/** What an app supplies; the session's own hooks (status, read-only, ended) are the client hook's. */
export type AppHandlers = Omit<Hooks, 'setStatus' | 'readOnly' | 'ended'>;
