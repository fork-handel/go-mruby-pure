import {Platform} from 'react-native';

export const safeParseJSON = <T = unknown>(value: string | T): T => {
    if (typeof value !== 'string') {
        return value as T;
    }
    try {
        return JSON.parse(value) as T;
    } catch {
        // mattermost-mobile's safeParseJSON keeps the raw value when it is not JSON
        return value as unknown as T;
    }
};

// Mattermost mobile uses this to distinguish the main Android activity from share activity.
// Plaat.fm has no share activity.
export const isMainActivity = () => {
    return Platform.OS !== 'android' ? true : true;
};
