import {useLocalSearchParams} from 'expo-router';
import {FileRoute} from '@/screens/logged_in/preview/FileRoute';
import {MediaPreview} from '@/screens/logged_in/preview/MediaPreview';
import {resolveDriveAlias} from '@plaatfm/core/utils/drive_alias';

/**
 * The read-only viewer: `/preview/<drive>/<path>`. Pictures, video and audio open here by default, and
 * anything opened here is launched with a read token. Editing is `/f/<fileId>`.
 */
export default function PreviewRoute() {
    const params = useLocalSearchParams<{driveAliasAndItem?: string | string[]}>();
    const segments = ([] as string[]).concat(params.driveAliasAndItem ?? []);

    return (
        <FileRoute target={(drives) => resolveDriveAlias(drives, segments)}>
            {(file) => <MediaPreview {...file} />}
        </FileRoute>
    );
}
