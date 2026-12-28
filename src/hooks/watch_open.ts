import {useDatabase} from '@nozbe/watermelondb/react';
import {useEffect} from 'react';
import {Alert, AppState, Platform} from 'react-native';

import FileProviderDomain from '@modules/file-provider';
import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {useServerUrl} from '@plaatfm/core/context/server';
import {getDriveById} from '@plaatfm/core/queries/servers/drive';
import {navigateToPreview} from '@plaatfm/core/utils/navigation';

export function useWatchOpen() {
    const server = useServerUrl();
    const database = useDatabase();

    useEffect(() => {
        const native = FileProviderDomain;
        if (Platform.OS !== 'ios' || !server || !native?.takeWatchOpen) return;

        let disposed = false;
        async function open() {
            if (AppState.currentState !== 'active') return;
            const file = await native?.takeWatchOpen?.(server);
            if (!file || disposed) return;
            let drive = await getDriveById(database, file.drive);
            if (!drive?.driveAlias) {
                await fetchDrives(server);
                drive = await getDriveById(database, file.drive);
            }
            if (disposed) return;
            if (!drive?.driveAlias) {
                Alert.alert('Cannot open file', 'This space is unavailable.');
                return;
            }
            navigateToPreview(drive.driveAlias, file.path.split('/').map(encodeURIComponent).join('/'));
        }
        const check = () => {
            void open().catch(() => console.warn('plaat-watch could not open file'));
        };
        const request = native.addListener('watchOpenFile', check);
        const state = AppState.addEventListener('change', check);
        check();
        return () => {
            disposed = true;
            request.remove();
            state.remove();
        };
    }, [database, server]);
}
