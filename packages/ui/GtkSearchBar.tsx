import {useState} from 'react';
import {type TextInputProps} from 'react-native';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import {cn} from '@plaatfm/ui/cn';
import {searchBar} from '@plaatfm/ui/gtk';

export {searchBar};

export default function GtkSearchBar({
    value,
    onChangeText,
    placeholder = 'Search this folder',
    icon = 'search',
    filter,
    className,
    ...rest
}: {
    value: string;
    onChangeText: (next: string) => void;
    placeholder?: string;
    /** `filter` where the entry narrows a list in place, so it reads apart from global search. */
    icon?: IconName;
    filter?: string;
    className?: string;
} & TextInputProps) {
    // RN has no :focus-within, so the entry tracks it for the ring Adwaita draws.
    const [focused, setFocused] = useState(false);
    const styles = searchBar({focused});

    return (
        // No outer spacing: where the entry sits is the container's business, and
        // baking it in made every caller fight it.
        <GtkBox className={cn(styles.root(), className)}>
            <GtkBox className={styles.field()}>
                <GtkImage name={icon} size={17} className={styles.icon()} />
                <GtkEntry
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColorClassName='accent-window-fg-color'
                    className={styles.input()}
                    {...rest}
                    onFocus={(e) => {
                        setFocused(true);
                        rest.onFocus?.(e);
                    }}
                    onBlur={(e) => {
                        setFocused(false);
                        rest.onBlur?.(e);
                    }}
                />
                {filter ? (
                    <GtkBox className={styles.filter()}>
                        <GtkLabel className={styles.filterLabel()}>{filter}</GtkLabel>
                    </GtkBox>
                ) : null}
            </GtkBox>
        </GtkBox>
    );
}
