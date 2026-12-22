import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * web-app-files/src/components/SideBar/Details/FileDetailsMultiple.vue: an
 * icon, an "N items selected" line, then a Files/Folders/Size definition
 * list, plus a spaces row when `showSpaceCount` is set (the spaces overview
 * passes it; a Resource of type "space" only appears there).
 */
/** The definition list, shared with the panel's node form (panels.ts). */
export function multipleRows(resources: Resource[], showSpaceCount = false): [string, string][] {
    const files = resources.filter((r) => r.type === 'file').length;
    const folders = resources.filter((r) => r.type === 'folder').length;
    const size = resources.reduce((sum, r) => sum + (r.type === 'file' ? r.size : 0), 0);
    const hasSize = resources.some((r) => r.type === 'file');
    const spaces = resources.filter((r) => String(r.type) === 'space').length;

    return [
        ['Files', String(files)],
        ['Folders', String(folders)],
        ...(showSpaceCount ? ([['Spaces', String(spaces)]] as [string, string][]) : []),
        ...(hasSize ? ([['Size', formatSize(size)]] as [string, string][]) : []),
    ];
}

export default function FileDetailsMultiple({
    resources,
    showSpaceCount = false,
}: {
    resources: Resource[];
    /** FileDetailsMultiple.vue's `showSpaceCount`, for the spaces overview. */
    showSpaceCount?: boolean;
}) {
    const rows = multipleRows(resources, showSpaceCount);

    return (
        <AdwStatusPage
            icon='files'
            compact
            title={`${resources.length} ${resources.length === 1 ? 'item' : 'items'} selected`}
        >
            <AdwPreferencesGroup title='Properties'>
                {rows.map(([label, value]) => (
                    <AdwActionRow key={label} title={label} suffix={<GtkLabel>{value}</GtkLabel>} />
                ))}
            </AdwPreferencesGroup>
        </AdwStatusPage>
    );
}
