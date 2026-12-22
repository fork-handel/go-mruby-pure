import type {Resource} from '@plaatfm/core/client/rest/webdav';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * Audio/AudioMetaPanel.vue, driven by the `oc:audio` DAV prop. Duration is
 * milliseconds on the wire; the source formats it hh:mm:ss past an hour and
 * mm:ss below, which is what `formatDuration` reproduces without luxon.
 */
function formatDuration(milliseconds: unknown) {
    const ms = typeof milliseconds === 'number' ? milliseconds : Number(milliseconds);
    if (!ms || Number.isNaN(ms)) return '-';

    const total = Math.floor(ms / 1000);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const pad = (n: number) => String(n).padStart(2, '0');

    return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/** "3 / 12" when a count is present, else just the number — as in the source. */
function ofCount(value: unknown, count: unknown) {
    if (!value) return '-';
    return count ? `${value} / ${count}` : String(value);
}

export function audioRows(resource: Resource): [string, string][] {
    const audio = resource.audio ?? {};
    return [
        ['Title', String(audio.title ?? '') || '-'],
        ['Duration', formatDuration(audio.duration)],
        ['Authors', String(audio.artist ?? '') || '-'],
        ['Album', String(audio.album ?? '') || '-'],
        ['Genre', String(audio.genre ?? '') || '-'],
        ['Year recorded', String(audio.year ?? '') || '-'],
        ['Track', ofCount(audio.track, audio.trackCount)],
        ['Disc', ofCount(audio.disc, audio.discCount)],
    ];
}

export default function AudioMetaPanel({resource}: {resource: Resource}) {
    return (
        <AdwPreferencesGroup>
            {audioRows(resource).map(([label, value]) => (
                <AdwActionRow key={label} title={label} suffix={<GtkLabel className=''>{value}</GtkLabel>} />
            ))}
        </AdwPreferencesGroup>
    );
}
