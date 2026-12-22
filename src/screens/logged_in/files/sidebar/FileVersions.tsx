import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * A past version of a file. Mirrors the fields FileVersions.vue reads off a
 * `Resource` (mdate, size, name-as-version-key) — there is no versions API in
 * this repo yet (web-client/src/webdav/listFileVersions.ts has no RN
 * counterpart), so this panel renders against whatever shape that API ends up
 * returning, passed in as a plain prop.
 */
export type FileVersion = {
    /** Version id/key, used to address it for restore/download. */
    key: string;
    mtime: string;
    size: number;
};

/** web-app-files/src/components/SideBar/Versions/FileVersions.vue */
export default function FileVersions({
    versions,
    isReadOnly = false,
    onRevert,
    onDownload,
}: {
    versions: FileVersion[];
    isReadOnly?: boolean;
    onRevert?: (version: FileVersion) => void;
    onDownload?: (version: FileVersion) => void;
}) {
    if (!versions.length) {
        return <AdwStatusPage compact icon='history' title='No versions available for this file' />;
    }

    return (
        <AdwPreferencesGroup>
            {versions.map((version) => (
                <AdwActionRow
                    key={version.key}
                    title={new Date(version.mtime).toLocaleString()}
                    subtitle={formatSize(version.size)}
                    suffix={
                        <GtkBox className='flex-row items-center gap-1'>
                            {!isReadOnly ? (
                                <GtkButton
                                    onPress={() => onRevert?.(version)}
                                    accessibilityRole='button'
                                    accessibilityLabel='Restore'
                                >
                                    <GtkImage name='rotate-ccw' className='' />
                                </GtkButton>
                            ) : null}
                            <GtkButton
                                onPress={() => onDownload?.(version)}
                                accessibilityRole='button'
                                accessibilityLabel='Download'
                            >
                                <GtkImage name='download' className='' />
                            </GtkButton>
                        </GtkBox>
                    }
                />
            ))}
        </AdwPreferencesGroup>
    );
}
