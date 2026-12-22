import type {Resource} from '@plaatfm/core/client/rest/webdav';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Exif/ExifPanel.vue. Every value comes from the `oc:photo`, `oc:image` and
 * `oc:location` DAV props, which api/webdav.ts requests as part of
 * DavProperties.Default. Missing values render "-", as in the source.
 */
const num = (value: unknown) => (typeof value === 'number' ? value : Number(value) || undefined);

export function exifRows(resource: Resource): [string, string][] {
    const photo = resource.photo ?? {};
    const image = resource.image ?? {};
    const location = resource.location ?? {};

    const width = num(image.width);
    const height = num(image.height);
    const orientation = num(photo.orientation);
    // 5–8 mean the image is rotated; tika normalises w/h to the orientation.
    const portrait = orientation !== undefined && [5, 6, 7, 8].includes(orientation);
    const dimensions = width && height ? (portrait ? `${height}x${width}` : `${width}x${height}`) : '-';

    const focalLength = num(photo.focalLength);
    const fNumber = num(photo.fNumber);
    const exposureDenominator = num(photo.exposureDenominator);
    const takenDateTime = photo.takenDateTime ? String(photo.takenDateTime) : '';
    const latitude = num(location.latitude);
    const longitude = num(location.longitude);

    return [
        ['Dimensions', dimensions],
        ['Device make', String(photo.cameraMake ?? '') || '-'],
        ['Device model', String(photo.cameraModel ?? '') || '-'],
        ['Focal length', focalLength ? `${focalLength} mm` : '-'],
        ['F number', fNumber ? `f/${fNumber}` : '-'],
        ['Exposure time', exposureDenominator ? `${num(photo.exposureNumerator) ?? 1}/${exposureDenominator}` : '-'],
        ['ISO', String(photo.iso ?? '') || '-'],
        ['Orientation', orientation !== undefined ? String(orientation) : '-'],
        ['Taken time', takenDateTime ? new Date(takenDateTime).toLocaleString() : '-'],
        ['Location', latitude && longitude ? `${latitude}, ${longitude}` : '-'],
    ];
}

export default function ExifPanel({
    resource,
    onCopyLocation,
}: {
    resource: Resource;
    /** The source offers a copy button beside Location when the clipboard is available. */
    onCopyLocation?: (value: string) => void;
}) {
    const rows = exifRows(resource);

    return (
        <AdwPreferencesGroup>
            {rows.map(([label, value]) => (
                <AdwActionRow
                    key={label}
                    title={label}
                    suffix={
                        label === 'Location' && value !== '-' && onCopyLocation ? (
                            <GtkBox className='flex-row items-center gap-2'>
                                <GtkLabel className=''>{value}</GtkLabel>
                                <GtkButton accessibilityLabel='Copy location' onPress={() => onCopyLocation(value)}>
                                    <GtkImage name='copy' className='' />
                                </GtkButton>
                            </GtkBox>
                        ) : (
                            <GtkLabel className=''>{value}</GtkLabel>
                        )
                    }
                />
            ))}
        </AdwPreferencesGroup>
    );
}
