import AdwAvatar from '@/components/adw/AdwAvatar';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

export type AvatarItem = {
    userId: string;
    userName: string;
    photoUrl?: string;
};

/**
 * Port of design-system's OcAvatars.vue (web-pkg's Avatars.vue re-exports it),
 * the stacked-avatar-group used for e.g. "shared with" lists. Only the
 * `avatarType: 'user'` case ports — the link/remote/group/guest avatar
 * variants (OcAvatarLink/Federated/Group/Guest) have no RN equivalents yet
 * and no caller in this app needs them, so `items` is typed to users only
 * rather than carrying an unused `avatarType` discriminant.
 */
export default function Avatars({
    items,
    maxDisplayed,
    stacked = true,
    width = 30,
}: {
    items: AvatarItem[];
    /** Beyond this many, the rest collapse into a "+N" badge. */
    maxDisplayed?: number;
    stacked?: boolean;
    width?: number;
}) {
    const overlapping = maxDisplayed !== undefined && maxDisplayed < items.length;
    const visible = overlapping ? items.slice(0, maxDisplayed) : items;
    const hiddenCount = overlapping ? items.length - maxDisplayed! : 0;

    return (
        <GtkBox
            accessibilityRole='none'
            accessibilityLabel={visible.map((item) => item.userName).join(',')}
            className={`flex-row items-center ${stacked ? '' : 'gap-1'}`}
        >
            {visible.map((item, index) => (
                <GtkBox key={item.userId} style={stacked && index > 0 ? {marginLeft: -width / 3} : undefined}>
                    <AdwAvatar name={item.userName} size={width} source={item.photoUrl} />
                </GtkBox>
            ))}
            {hiddenCount > 0 ? (
                <GtkBox
                    style={{
                        width,
                        height: width,
                        borderRadius: width / 2,
                        ...(stacked && visible.length > 0 ? {marginLeft: -width / 3} : null),
                    }}
                    className='items-center justify-center'
                >
                    <GtkLabel style={{fontSize: width / 2.5}} className=''>
                        +{hiddenCount}
                    </GtkLabel>
                </GtkBox>
            ) : null}
        </GtkBox>
    );
}
