import {useMemo, useState} from 'react';

import AdwActionRow from '@/components/adw/AdwActionRow';
import AdwPreferencesGroup from '@/components/adw/AdwPreferencesGroup';
import AdwSpinner from '@/components/adw/AdwSpinner';
import AdwStatusPage from '@/components/adw/AdwStatusPage';
import AdwAvatar from '@/components/adw/AdwAvatar';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import type {Activity} from '@/api/rest/types';
import type {Resource} from '@/api/rest/webdav';
import {useServerUrl} from '@/context/server';
import {getUserPhotoSource} from '@/api/useWebdavSource';
import {fetchActivities} from '@/actions/remote/activity';
import useDidMount from '@/hooks/useDidMount';

import type ActivityModel from '@/database/models/server/activity';

/**
 * ActivitiesPanel.vue — the timeline of what happened to a resource. The
 * server returns a message template plus variables; the actor and sharee
 * render as avatars (ActivitiesPanel.vue's `getAvatarsFromActivity`) and the
 * message is interpolated around them.
 *
 * The KQL filter is `itemid:<id>`, matching the source's `getActivities` call.
 */
type ActivityVar = {id?: string; displayName?: string; name?: string};

type ActivityLike = Pick<Activity, 'template' | 'times'>;

type Props = {
    resource: Resource;
    activities: ActivityModel[];
};

function getVar(activity: ActivityLike, key: string): ActivityVar | undefined {
    const v = activity.template?.variables?.[key];
    return v && typeof v === 'object' ? (v as ActivityVar) : undefined;
}

export function interpolate(activity: ActivityLike) {
    return (activity.template?.message ?? '').replace(
        /\{([^}]+)\}/g,
        (_match, key: string) => {
            const variable = getVar(activity, key);
            return variable?.displayName ?? variable?.name ?? '';
        },
    );
}

/** ActivitiesPanel.vue's `getAvatarsFromActivity`: the actor, then the sharee. */
function actors(activity: ActivityLike) {
    return ['user', 'sharee'].
        map((key) => getVar(activity, key)).
        filter(
            (entry): entry is ActivityVar & {displayName: string} =>
                !!entry?.displayName,
        );
}

function matchesResource(activity: ActivityModel, resourceId: string) {
    const template = activity.template as Activity['template'] | undefined;
    const vars = template?.variables as Record<string, ActivityVar> | undefined;
    if (!vars) {
        return false;
    }
    // itemid KQL targets the resource; match the resource variable (and be
    // permissive for other variable shapes carrying the same id).
    return Object.values(vars).some((v) => v && typeof v === 'object' && (v as ActivityVar).id === resourceId);
}

export default function ActivitiesPanel({resource, activities}: Props) {
    const serverUrl = useServerUrl();
    const [loading, setLoading] = useState(true);
    const photoSource = (id?: string) =>
        (id && serverUrl ? getUserPhotoSource(serverUrl, id) : undefined);

    useDidMount(() => {
        fetchActivities(serverUrl, `itemid:${resource.id}`).finally(() => setLoading(false));
    });

    const resourceActivities = useMemo(() => {
        return activities.
            filter((a) => matchesResource(a, resource.id)).
            map((a) => ({
                id: a.activityId || a.id,
                times: (a.times as Activity['times']) ?? {recordedTime: ''},
                template: (a.template as Activity['template']) ?? {message: '', variables: {}},
            }));
    }, [activities, resource.id]);

    if (loading && !resourceActivities.length) {
        return (
            <GtkBox className='items-center justify-center p-4'>
                <AdwSpinner/>
            </GtkBox>
        );
    }

    if (!resourceActivities.length) {
        return <AdwStatusPage icon='activity' title='No activities'/>;
    }

    const footer = `Showing ${resourceActivities.length} ${resourceActivities.length === 1 ? 'activity' : 'activities'}`;

    return (
        <GtkBox className={cn('gap-2')}>
            <AdwPreferencesGroup>
                {resourceActivities.map((activity) => (
                    <AdwActionRow
                        key={activity.id}
                        title={interpolate(activity)}
                        subtitle={new Date(activity.times.recordedTime).toLocaleString()}
                        prefix={
                            <GtkBox className={cn('flex-row')}>
                                {actors(activity).map((actor, index) => (
                                    <AdwAvatar
                                        key={actor.id ?? actor.displayName}
                                        name={actor.displayName ?? ''}
                                        size={24}
                                        source={photoSource(actor.id)}
                                        className={cn(index > 0 ? '-ml-2' : undefined)}
                                    />
                                ))}
                            </GtkBox>
                        }
                    />
                ))}
            </AdwPreferencesGroup>
            <GtkLabel className={cn("px-1")}>
                {footer}
            </GtkLabel>
        </GtkBox>
    );
}
