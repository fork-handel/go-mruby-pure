import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage, {type IconName} from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {viewSwitcherBar} from '@/components/adw/gtk';

/**
 * AdwViewSwitcherBar - bottom view switcher for narrow layouts.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type ViewSwitcherItem = {key: string; label: string; icon: IconName; badge?: number};

export type AdwViewSwitcherBarProps = {
    items: ViewSwitcherItem[];
    selected: string;
    onSelect: (key: string) => void;
    className?: string;
};

export {viewSwitcherBar};

export default function AdwViewSwitcherBar({items, selected, onSelect, className}: AdwViewSwitcherBarProps) {
    const styles = viewSwitcherBar();
    return (
        <GtkBox className={cn(styles.root(), className)}>
            {items.map((item) => {
                const active = item.key === selected;
                const itemStyles = viewSwitcherBar({active});

                return (
                    <GtkButton
                        key={item.key}
                        accessibilityRole='tab'
                        accessibilityState={{selected: active}}
                        onPress={() => onSelect(item.key)}
                        data-selected={active}
                        className={itemStyles.item()}
                    >
                        <GtkBox>
                            <GtkImage name={item.icon} size={21} className={itemStyles.icon()} />
                            {item.badge ? (
                                <GtkBox className={itemStyles.badge()}>
                                    <GtkLabel className={itemStyles.badgeLabel()}>{item.badge}</GtkLabel>
                                </GtkBox>
                            ) : null}
                        </GtkBox>
                        <GtkLabel data-selected={active} className={itemStyles.label()}>
                            {item.label}
                        </GtkLabel>
                    </GtkButton>
                );
            })}
        </GtkBox>
    );
}
