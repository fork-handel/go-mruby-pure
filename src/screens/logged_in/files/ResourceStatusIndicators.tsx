import {GLOBAL_FILES_RESOURCE_INDICATOR} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import {evaluate} from '@plaatfm/extension-system/visibility';
import {getAppContext} from '@/extensions/points';
import {isInsideVault} from '@plaatfm/core/utils/vault';
import {getVaultRoot} from '@plaatfm/core/store/vault_store';
import {useVault} from '@/hooks/vault';
import {useServerUrl} from '@plaatfm/core/context/server';
import GtkButton from '@plaatfm/ui/GtkButton';

import {debug} from '@plaatfm/ui/debug';

/**
 * ResourceStatusIndicators.vue / useResourceIndicators.ts: the badges after a
 * resource's name. Each indicator here is driven by a field the PROPFIND in
 * api/webdav.ts actually requests.
 *
 * Share-type ids come from OpenCloud's OCS share types: 0 user, 1 group, 3 link.
 * Not ported: the space-only tags (`disabled`, `hasTrashedItems`) and the
 * per-role icons, which need a SpaceResource type and `shareRoles`.
 *
 * On top of those built-ins, `global.files.resource-indicator` contributes
 * more — rclone-crypt's locked/unlocked vault badges are registered there
 * (extensions/vaultIndicator.ts), and Vue renders both sources in the same
 * row, which is what the hook below does.
 */
type Indicator = {id: string; label: string; icon: IconName; onPress?: () => void};

const log = debug('plaat:render');

export function indicatorsFor(resource: Resource): Indicator[] {
    const indicators: Indicator[] = [];
    const shareTypes = resource.shareTypes ?? [];

    if (resource.locked) indicators.push({id: 'locked', label: 'Locked', icon: 'lock'});
    if (resource.processing) indicators.push({id: 'processing', label: 'Processing', icon: 'hourglass'});
    if (shareTypes.includes(0) || shareTypes.includes(1))
        indicators.push({id: 'shared', label: 'Shared with people', icon: 'users'});
    if (shareTypes.includes(3)) indicators.push({id: 'link', label: 'Shared by link', icon: 'link'});
    if (resource.tags?.length) indicators.push({id: 'tags', label: `Tags: ${resource.tags.join(',')}`, icon: 'tag'});

    return indicators;
}

/** The built-in indicators plus every contributed one that applies. */
function useIndicators(resource: Resource): Indicator[] {
    const serverUrl = useServerUrl();
    const {resourceIndicator} = useExtensionPoint(GLOBAL_FILES_RESOURCE_INDICATOR);
    useVault();
    log('useIndicators', resource.id);
    const context = {
        app: getAppContext(serverUrl),
        resource,
        isVaultRoot: resource.type === 'folder' && isInsideVault(resource.path) && resource.path === getVaultRoot(),
    };
    return [
        ...indicatorsFor(resource),
        ...resourceIndicator
            .filter((indicator) => evaluate(indicator.isVisible, context))
            .map((indicator) => ({
                id: indicator.id,
                label: indicator.label(),
                icon: (indicator.icon ?? 'info') as IconName,
                onPress: indicator.onPress ? () => indicator.onPress?.(resource) : undefined,
            })),
    ];
}

export default function ResourceStatusIndicators({
    resource,
    onPress,
}: {
    resource: Resource;
    /** Web opens the matching sidebar panel; the caller decides which. */
    onPress?: (indicator: Indicator) => void;
}) {
    const indicators = useIndicators(resource);
    if (!indicators.length) return null;

    return (
        <GtkBox className='flex-row items-center gap-1'>
            {indicators.map((indicator) => (
                <GtkButton
                    key={indicator.id}
                    accessibilityRole={indicator.onPress || onPress ? 'button' : 'image'}
                    accessibilityLabel={indicator.label}
                    onPress={indicator.onPress ?? (onPress ? () => onPress(indicator) : undefined)}
                >
                    <GtkImage name={indicator.icon} size={12} className='' />
                </GtkButton>
            ))}
        </GtkBox>
    );
}
