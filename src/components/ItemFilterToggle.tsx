import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-pkg/src/components/ItemFilterToggle.vue: a chip that's just an
 * on/off switch (e.g. "Show hidden files"), no dropdown.
 *
 * Web persists `filterActive` to `?q_<filterName>=true` via `useRouteQuery`;
 * on native this is fully controlled — the caller owns `active` (prefs.ts is
 * the natural home for a persisted one) and gets `onToggle`.
 */
export default function ItemFilterToggle({
    filterLabel,
    active,
    onToggle,
}: {
    filterLabel: string;
    active: boolean;
    onToggle: (active: boolean) => void;
}) {
    return (
        <GtkButton onPress={() => onToggle(!active)} className={`rounded-full border px-3 py-1.5 ${active ? '' : ''}`}>
            <GtkLabel className={active ? '' : ''}>{filterLabel}</GtkLabel>
        </GtkButton>
    );
}
