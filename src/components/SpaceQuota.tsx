import type {Drive} from '@plaatfm/core/client/rest/types';
import {formatSize} from '@/screens/logged_in/files/ResourceSize';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * web-pkg/src/components/SpaceQuota.vue: a label ("X of Y used (Z% used)", or
 * "X used (no restriction)" when there's no total) over a thin progress bar.
 * `spaceQuota.state` (normal/near-full/critical/...) isn't on our `Drive.quota`
 * type, so the bar turns role-error past 90% used instead of using server state.
 */
export default function SpaceQuota({quota}: {quota: Drive['quota']}) {
    const total = quota?.total ?? 0;
    const used = quota?.used ?? 0;
    const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
    const label =
        total > 0
            ? `${formatSize(used)} of ${formatSize(total)} used (${percent}% used)`
            : `${formatSize(used)} used (no restriction)`;

    return (
        <GtkBox>
            <GtkLabel className='mb-2'>{label}</GtkLabel>
            <GtkBox className='h-1.5 w-full overflow-hidden'>
                {total > 0 ? (
                    <GtkBox style={{width: `${percent}%`}} className={`h-full ${percent >= 90 ? '' : ''}`} />
                ) : null}
            </GtkBox>
        </GtkBox>
    );
}
