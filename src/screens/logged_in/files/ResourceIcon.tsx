import type {ComponentType} from 'react';
import type {PapirusIconProps} from 'expo-icons-papyrus';
import ApplicationJson from 'expo-icons-papyrus/icons/application-json';
import ApplicationPdf from 'expo-icons-papyrus/icons/application-pdf';
import ApplicationZip from 'expo-icons-papyrus/icons/application-zip';
import AudioXGeneric from 'expo-icons-papyrus/icons/audio-x-generic';
import Folder from 'expo-icons-papyrus/icons/folder';
import FolderLocked from 'expo-icons-papyrus/icons/folder-locked';
import ImageXGeneric from 'expo-icons-papyrus/icons/image-x-generic';
import TextCsv from 'expo-icons-papyrus/icons/text-csv';
import TextHtml from 'expo-icons-papyrus/icons/text-html';
import TextMarkdown from 'expo-icons-papyrus/icons/text-markdown';
import TextPlain from 'expo-icons-papyrus/icons/text-plain';
import TextXPython from 'expo-icons-papyrus/icons/text-x-python';
import TextXScript from 'expo-icons-papyrus/icons/text-x-script';
import Unknown from 'expo-icons-papyrus/icons/unknown';
import VideoXGeneric from 'expo-icons-papyrus/icons/video-x-generic';
import XContentEbookReader from 'expo-icons-papyrus/icons/x-content-ebook-reader';
import XOfficeDocument from 'expo-icons-papyrus/icons/x-office-document';
import XOfficePresentation from 'expo-icons-papyrus/icons/x-office-presentation';
import XOfficeSpreadsheet from 'expo-icons-papyrus/icons/x-office-spreadsheet';
import {useState} from 'react';
import {Image as UniwindImage} from 'expo-image';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {extensionOf} from '@plaatfm/core/utils/file_extension';
import {useIconClaim} from '@/hooks/apps';
import {usePreviewSource} from '@plaatfm/core/queries/usePreviewSource';
import GtkBox from '@plaatfm/ui/GtkBox';

type PapirusIcon = ComponentType<PapirusIconProps>;

/**
 * ResourceIcon.vue maps an extension to an icon and a colour. Papirus draws
 * each mimetype in its own palette, so the colour half of that mapping is
 * gone: the artwork carries it.
 */
const GROUPS: {icon: PapirusIcon; extensions: string[]}[] = [
    {icon: ImageXGeneric, extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'heic', 'svg', 'bmp', 'tiff']},
    {icon: VideoXGeneric, extensions: ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v']},
    {icon: AudioXGeneric, extensions: ['mp3', 'wav', 'flac', 'm4a', 'ogg', 'aac']},
    {icon: ApplicationPdf, extensions: ['pdf']},
    {icon: XContentEbookReader, extensions: ['epub']},
    {icon: XOfficeDocument, extensions: ['doc', 'docx', 'odt', 'rtf']},
    {icon: TextMarkdown, extensions: ['md']},
    {icon: TextPlain, extensions: ['txt']},
    {icon: XOfficeSpreadsheet, extensions: ['xls', 'xlsx', 'ods']},
    {icon: TextCsv, extensions: ['csv']},
    {icon: XOfficePresentation, extensions: ['ppt', 'pptx', 'odp']},
    {icon: ApplicationZip, extensions: ['zip', 'tar', 'gz', 'bz2', '7z', 'rar']},
    {icon: ApplicationJson, extensions: ['json']},
    {icon: TextXPython, extensions: ['py']},
    {icon: TextHtml, extensions: ['html']},
    {
        icon: TextXScript,
        extensions: ['ts', 'tsx', 'js', 'jsx', 'sh', 'rb', 'go', 'rs', 'swift', 'vue', 'css', 'yml', 'yaml'],
    },
];

/**
 * ResourceIcon.vue's first lookup: an app's own `appInfo` claim may name the
 * icon for the type it claims, which beats the extension groups above (a
 * `.vault` folder is the case that matters — rclone-crypt claims it as a
 * folder type purely to change its icon). Web resolves those names against
 * remixicon; this port draws Papirus, so only the names manifests actually
 * use are mapped, and anything unmapped falls through to the groups.
 */
const CLAIM_ICONS: Record<string, PapirusIcon> = {
    'resource-type-vault': FolderLocked,
    'resource-type-pdf': ApplicationPdf,
    'file-text': TextPlain,
    'book-read': XContentEbookReader,
};

export {extensionOf};

export default function ResourceIcon({
    resource,
    size = 'size-6',
    driveId,
    fill = false,
}: {
    resource: Resource;
    /** `size-6` in the table, `size-14` on a tile — matches ResourceIcon's sizeClass. */
    size?: string;
    /**
     * With a drive, a file the server can render shows its thumbnail instead of
     * its mimetype icon -- useLoadPreview's job in the Vue list. The tile's
     * larger box is `fit`, the table's 64px one `thumbnail`, as upstream's
     * `defaultProcessor` picks them.
     */
    driveId?: string;
    /**
     * The thumbnail takes the whole box the caller laid out rather than the
     * icon's square -- ResourceTile.vue's `tile-preview size-full object-cover`,
     * where the mimetype icon is only the `v-else`. `size` still sizes that
     * fallback icon, which stays small in the middle of the preview area.
     */
    fill?: boolean;
}) {
    const claim = useIconClaim(resource);
    const claimed = claim?.icon ? CLAIM_ICONS[claim.icon] : undefined;
    const [failed, setFailed] = useState(false);

    // Papirus art is drawn with its own padding, so it fills the box the caller
    // sized rather than sitting inside it like a glyph did.
    const px = (Number(size.replace('size-', '')) || 6) * 4;

    const {source: thumbnail, onSettled} = usePreviewSource(
        resource.hasPreview && !failed ? driveId : undefined,
        resource,
        fill ? {width: 512, height: 512, processor: 'fit'} : {width: 64, height: 64, processor: 'thumbnail'},
    );

    const Icon =
        claimed ??
        (resource.type === 'folder'
            ? Folder
            : (GROUPS.find((g) => g.extensions.includes(extensionOf(resource.name)))?.icon ?? Unknown));

    // The icon stays underneath: a preview that is still in flight, or that
    // the server declined, must not leave the row blank.
    return (
        <GtkBox className={`${fill ? 'size-full' : size} items-center justify-center overflow-hidden`}>
            <Icon size={px} />
            {thumbnail ? (
                // `cover`, as upstream's `object-cover` is in both the tile and the
                // list: a 16/9 screenshot letterboxed into the list's 24px square is
                // 24x13 of picture and reads as an empty cell.
                <UniwindImage
                    source={thumbnail}
                    accessibilityLabel={resource.name}
                    contentFit='cover'
                    transition={100}
                    onLoadEnd={onSettled}
                    onError={() => {
                        onSettled();
                        setFailed(true);
                    }}
                    style={{position: 'absolute', inset: 0, borderRadius: 3}}
                />
            ) : null}
        </GtkBox>
    );
}
