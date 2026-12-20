import {forwardRef, useCallback, useEffect, useRef, useState} from 'react';
import {Animated, Pressable, type TextInput, type TextInputProps, View} from 'react-native';
import GtkButton from '@/components/adw/GtkButton';
import GtkEntry from '@/components/adw/GtkEntry';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import {passwordEntryRow} from '@/components/adw/gtk';

export type AdwPasswordEntryRowProps = {
    title: string;
    value?: string;
    text?: string;
    onChangeText?: (next: string) => void;
    onChanged?: (text: string) => void;
    placeholder?: string;
    error?: string;
    editable?: boolean;
    disabled?: boolean;
    autoCapitalize?: TextInputProps['autoCapitalize'];
    autoCorrect?: TextInputProps['autoCorrect'];
    keyboardType?: TextInputProps['keyboardType'];
    inputMode?: TextInputProps['inputMode'];
    onSubmitEditing?: TextInputProps['onSubmitEditing'];
    autoFocus?: boolean;
    className?: string;
    testID?: string;
};
export {passwordEntryRow};

const AdwPasswordEntryRow = forwardRef<TextInput, AdwPasswordEntryRowProps>(function AdwPasswordEntryRow(
    {
        title,
        value,
        text,
        onChangeText,
        onChanged,
        placeholder,
        error,
        editable = true,
        disabled = false,
        autoCapitalize = 'none',
        autoCorrect = false,
        keyboardType,
        inputMode,
        onSubmitEditing,
        autoFocus,
        className,
        testID,
    },
    ref,
) {
    const [focused, setFocused] = useState(false);
    const [visible, setVisible] = useState(false);
    const inputRef = useRef<TextInput>(null);
    const currentText = text ?? value ?? '';
    const isEditable = editable && !disabled;
    const expanded = focused || currentText.length > 0;
    const anim = useRef(new Animated.Value(expanded ? 1 : 0)).current;
    useEffect(() => {
        Animated.timing(anim, {toValue: expanded ? 1 : 0, duration: 150, useNativeDriver: false}).start();
    }, [expanded, anim]);
    const setRefs = useCallback(
        (node: TextInput | null) => {
            (inputRef as any).current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) (ref as any).current = node;
        },
        [ref],
    );
    const styles = passwordEntryRow({focused, hasError: !!error, disabled});
    const titleStyle = {
        top: anim.interpolate({inputRange: [0, 1], outputRange: [15, 6]}),
        fontSize: anim.interpolate({inputRange: [0, 1], outputRange: [15, 12]}),
    } as const;
    return (
        <View className={className}>
            <Pressable
                className={styles.root()}
                onPress={() => (inputRef.current as any)?.focus()}
                disabled={!isEditable}
            >
                <View className={styles.editable()}>
                    <Animated.Text className={styles.title()} style={titleStyle} numberOfLines={1} pointerEvents='none'>
                        {title}
                    </Animated.Text>
                    <GtkEntry
                        ref={setRefs as any}
                        testID={testID}
                        value={currentText}
                        onChangeText={(next) => {
                            onChangeText?.(next);
                            onChanged?.(next);
                        }}
                        placeholder={expanded ? (placeholder ?? '') : ''}
                        editable={isEditable}
                        secureTextEntry={!visible}
                        accessibilityLabel={title}
                        autoCapitalize={autoCapitalize}
                        autoCorrect={autoCorrect}
                        keyboardType={keyboardType}
                        inputMode={inputMode}
                        autoFocus={autoFocus}
                        onSubmitEditing={onSubmitEditing}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        className={styles.input()}
                        style={{outlineStyle: 'none'} as any}
                    />
                </View>
                <GtkButton
                    accessibilityRole='button'
                    accessibilityLabel={visible ? 'Hide password' : 'Show password'}
                    onPress={() => setVisible((v) => !v)}
                    disabled={disabled}
                    className={styles.toggle()}
                >
                    <GtkImage name={visible ? 'eye-off' : 'eye'} size={16} className={styles.toggleIcon()} />
                </GtkButton>
            </Pressable>
            {error ? (
                <GtkLabel className={styles.error()} testID={testID ? `${testID}.error` : undefined}>
                    {error}
                </GtkLabel>
            ) : null}
        </View>
    );
});
export default AdwPasswordEntryRow;
