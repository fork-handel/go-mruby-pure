import {useRef, useState} from 'react';
import {type TextInputKeyPressEvent} from 'react-native';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkBox from '@/components/adw/GtkBox';
import GtkEntry from '@/components/adw/GtkEntry';
import {cn} from '@/lib/cn';
import {locationEntry} from '@/components/adw/gtk';

export {locationEntry};

/** The longest string every candidate starts with, which is what GTK inserts. */
function commonPrefix(candidates: string[]) {
    if (candidates.length === 0) return '';

    return candidates.reduce((prefix, candidate) => {
        let i = 0;
        while (i < prefix.length && i < candidate.length && prefix[i] === candidate[i]) i++;
        return prefix.slice(0, i);
    });
}

/**
 * nautilus-location-entry.c, a GtkEntry subclass. Typing inserts the longest
 * common prefix of the matching paths and leaves it selected; Tab (or Right /
 * End) accepts that selection and completes again from there; backspacing
 * narrows the candidates without inserting anything.
 *
 * Tab and Escape only arrive on web, where react-native-web routes `onKeyPress`
 * through keydown. A touch keyboard has neither key, so nothing is lost.
 */
export default function NautilusLocationEntry({
    location,
    completions = [],
    onLocationChanged,
    onCancel,
    className,
}: {
    /** The current folder's path; the entry opens on it, fully selected. */
    location: string;
    /** Candidate absolute paths, as GtkEntryCompletion's model. */
    completions?: string[];
    onLocationChanged: (location: string) => void;
    onCancel: () => void;
    className?: string;
}) {
    const [text, setText] = useState(location);
    const [selection, setSelection] = useState<{start: number; end: number} | undefined>(undefined);
    const [focused, setFocused] = useState(true);
    const previous = useRef(location);
    const styles = locationEntry({focused});

    /** update_action(): away from the current location it goes there, on it it clears. */
    const goto = text !== location;

    const complete = (typed: string) => {
        const prefix = commonPrefix(completions.filter((candidate) => candidate.startsWith(typed)));

        if (prefix.length <= typed.length) {
            setText(typed);
            setSelection(undefined);
            return;
        }

        setText(prefix);
        setSelection({start: typed.length, end: prefix.length});
    };

    const change = (next: string) => {
        const inserting = next.length > previous.current.length;
        previous.current = next;

        // on_after_delete_text() completes the list but inserts no prefix.
        if (!inserting) {
            setText(next);
            setSelection(undefined);
            return;
        }

        complete(next);
    };

    const keyPress = (event: TextInputKeyPressEvent) => {
        const {key} = event.nativeEvent;

        if (key === 'Escape') {
            event.preventDefault();
            onCancel();
            return;
        }

        const selected = selection !== undefined && selection.start !== selection.end;

        // Tab, Right and End accept the inserted completion by putting the caret
        // after it, then complete again from the longer text.
        if ((key === 'Tab' || key === 'Right' || key === 'End') && selected) {
            event.preventDefault();
            previous.current = text;
            setSelection({start: text.length, end: text.length});
            complete(text);
            return;
        }

        if (key === 'Tab') {
            event.preventDefault();
        }
    };

    return (
        <GtkBox className={cn(styles.root(), className)}>
            <GtkEntry
                autoFocus
                selectTextOnFocus
                value={text}
                selection={selection}
                onChangeText={change}
                onKeyPress={keyPress}
                onSubmitEditing={() => onLocationChanged(text)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                // GTK_INPUT_PURPOSE_URL plus NO_SPELLCHECK and NO_EMOJI.
                inputMode='url'
                autoCapitalize='none'
                autoCorrect={false}
                spellCheck={false}
                accessibilityLabel='Location'
                className={styles.input()}
            />
            <GtkButton
                accessibilityRole='button'
                accessibilityLabel={goto ? 'Go to Location' : 'Clear Entry'}
                onPress={() => (goto ? onLocationChanged(text) : change(''))}
                className={styles.action()}
            >
                <GtkImage name={goto ? 'arrow-right' : 'x'} size={16} />
            </GtkButton>
        </GtkBox>
    );
}
