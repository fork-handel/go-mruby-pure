import {forwardRef, useState} from 'react';
import {TextInput, type TextInputProps} from 'react-native';
import {entry as entryDef} from '@plaatfm/ui/gtk';
import {cn} from '@plaatfm/ui/cn';

export type GtkEntryProps = TextInputProps & {className?: string; error?: boolean};

export {entryDef as entry};

const GtkEntry = forwardRef<React.ComponentRef<typeof TextInput>, GtkEntryProps>(function GtkEntry(
    {className, editable = true, error = false, onFocus, onBlur, ...props},
    ref,
) {
    const [focused, setFocused] = useState(false);
    const state = !editable ? 'disabled' : error ? 'error' : focused ? 'focus' : undefined;
    return (
        <TextInput
            ref={ref}
            editable={editable}
            placeholderTextColor='color-mix(in srgb, currentColor 55%, transparent)'
            className={cn(entryDef({state}), className)}
            onFocus={(e) => {
                setFocused(true);
                onFocus?.(e);
            }}
            onBlur={(e) => {
                setFocused(false);
                onBlur?.(e);
            }}
            {...props}
        />
    );
});

export default GtkEntry;
