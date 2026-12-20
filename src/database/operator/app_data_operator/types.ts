export type AppInfo = {
    build_number: string;
    created_at: number;
    version_number: string;
};

export type IdValue = {
    id: string;
    value: unknown;
};

export type HandleInfoArgs = {
    info?: AppInfo[];
    prepareRecordsOnly?: boolean;
};

export type HandleGlobalArgs = {
    globals?: IdValue[];
    prepareRecordsOnly?: boolean;
};
