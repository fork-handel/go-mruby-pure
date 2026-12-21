import 'react-native';

/** uniwind reads data-* props for its data variants but does not type them. */
type DataAttributes = {[key: `data-${string}`]: string | number | boolean | undefined};

declare module 'react-native' {
    interface ViewProps extends DataAttributes {}
    interface PressableProps extends DataAttributes {}
    interface TextProps extends DataAttributes {}
    interface TextInputProps extends DataAttributes {}
}
