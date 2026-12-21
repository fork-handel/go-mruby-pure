import GtkLabel from '@plaatfm/ui/GtkLabel';

/** ResourceSize.vue: "--" for an unknown size, otherwise a binary-prefixed value. */
export function formatSize(bytes: number) {
    if (!Number.isFinite(bytes) || bytes < 0) return '--';
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

export default function ResourceSize({size}: {size: number}) {
    return (
        <GtkLabel variant='dim-label' className='tabular-nums'>
            {formatSize(size)}
        </GtkLabel>
    );
}
