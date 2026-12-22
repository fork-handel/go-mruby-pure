import {forwardRef, useCallback, useEffect, useRef, useState} from 'react';
import {Animated, Pressable, type TextInput, type TextInputProps, View} from 'react-native';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {entryRow} from '@plaatfm/ui/gtk';

export type AdwEntryRowProps = {
    title: string;
    value?: string;
    text?: string;
    onChangeText?: (next: string) => void;
    onChanged?: (text: string) => void;
    onApply?: () => void;
    onEntryActivated?: () => void;
    showApplyButton?: boolean;
    prefix?: React.ReactNode;
    suffix?: React.ReactNode;
    prefixWidget?: React.ReactNode;
    suffixWidget?: React.ReactNode;
    placeholder?: string;
    error?: string;
    editable?: boolean;
    disabled?: boolean;
    visibility?: boolean;
    secureTextEntry?: boolean;
    autoCapitalize?: TextInputProps['autoCapitalize'];
    autoCorrect?: TextInputProps['autoCorrect'];
    keyboardType?: TextInputProps['keyboardType'];
    inputMode?: TextInputProps['inputMode'];
    onSubmitEditing?: TextInputProps['onSubmitEditing'];
    autoFocus?: boolean;
    maxLength?: number;
    tooltipText?: string;
    className?: string;
    testID?: string;
};

export {entryRow};

const AdwEntryRow = forwardRef<TextInput, AdwEntryRowProps>(function AdwEntryRow(
    {
        title,
        value,
        text,
        onChangeText,
        onChanged,
        onApply,
        onEntryActivated,
        showApplyButton = false,
        prefix,
        suffix,
        prefixWidget,
        suffixWidget,
        placeholder,
        error,
        editable = true,
        disabled = false,
        visibility,
        secureTextEntry,
        autoCapitalize,
        autoCorrect,
        keyboardType,
        inputMode,
        onSubmitEditing,
        autoFocus,
        maxLength,
        className,
        testID,
    },
    ref,
) {
    const [focused, setFocused] = useState(false);
    const [textChanged, setTextChanged] = useState(false);
    const inputRef = useRef<TextInput>(null);
    const currentText = text ?? value ?? '';
    const isEditable = editable && !disabled;
    const expanded = focused || currentText.length > 0 || textChanged;
    const anim = useRef(new Animated.Value(expanded ? 1 : 0)).current;
    useEffect(() => {
        Animated.timing(anim, {toValue: expanded ? 1 : 0, duration: 150, useNativeDriver: false}).start();
    }, [expanded, anim]);
    if (!showApplyButton && textChanged) setTextChanged(false);
    const styles = entryRow({focused, hasError: !!error, disabled});
    const before = prefixWidget ?? prefix;
    const [revealed, setRevealed] = useState(false);
    const isPassword = secureTextEntry ?? visibility === false;
    const isSecure = isPassword && !revealed;
    const toggle = isPassword ? (
        <GtkButton
            accessibilityRole='button'
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            onPress={() => setRevealed((v) => !v)}
            disabled={disabled}
            className='size-8 items-center justify-center rounded-full p-0'
        >
            <GtkImage name={revealed ? 'eye-off' : 'eye'} size={16} />
        </GtkButton>
    ) : null;
    const after = toggle ?? suffixWidget ?? suffix;
    const setRefs = useCallback(
        (node: TextInput | null) => {
            (inputRef as any).current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) (ref as any).current = node;
        },
        [ref],
    );
    const handleChange = useCallback(
        (next: string) => {
            onChangeText?.(next);
            onChanged?.(next);
            if (showApplyButton) setTextChanged(true);
        },
        [onChangeText, onChanged, showApplyButton],
    );
    const handleSubmit = useCallback(() => {
        if (textChanged) {
            onApply?.();
            setTextChanged(false);
        } else {
            onEntryActivated?.();
        }
        onSubmitEditing?.({} as any);
    }, [textChanged, onApply, onEntryActivated, onSubmitEditing]);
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
                {before ? <View className={styles.prefixes()}>{before}</View> : null}
                <View className={styles.editable()}>
                    <Animated.Text className={styles.title()} style={titleStyle} numberOfLines={1} pointerEvents='none'>
                        {title}
                    </Animated.Text>
                    <GtkEntry
                        ref={setRefs as any}
                        testID={testID}
                        value={currentText}
                        onChangeText={handleChange}
                        placeholder={expanded ? (placeholder ?? '') : ''}
                        editable={isEditable}
                        secureTextEntry={isSecure}
                        accessibilityLabel={title}
                        autoCapitalize={autoCapitalize}
                        autoCorrect={autoCorrect}
                        keyboardType={keyboardType}
                        inputMode={inputMode}
                        autoFocus={autoFocus}
                        maxLength={maxLength}
                        onSubmitEditing={handleSubmit}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        className={styles.input()}
                        style={{outlineStyle: 'none'} as any}
                    />
                </View>
                {textChanged && showApplyButton ? (
                    <GtkButton
                        accessibilityRole='button'
                        accessibilityLabel='Apply'
                        onPress={() => {
                            onApply?.();
                            setTextChanged(false);
                        }}
                        className={styles.applyButton()}
                    >
                        <GtkImage name='check' size={16} className={styles.applyIcon()} />
                    </GtkButton>
                ) : null}
                {after ? <View className={styles.suffixes()}>{after}</View> : null}
            </Pressable>
            {error ? (
                <GtkLabel className={styles.error()} testID={testID ? `${testID}.error` : undefined}>
                    {error}
                </GtkLabel>
            ) : null}
        </View>
    );
});

export default AdwEntryRow;
