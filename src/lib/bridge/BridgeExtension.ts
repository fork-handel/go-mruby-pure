// Vendored from 10play/10tap-editor (src/bridges/base.ts), MIT.
//
// A bridge declares a feature once: its tiptap extension, the command that
// drives it, and the state the toolbar reads back. Tentap's own transport is
// a react-native-webview and a wire protocol; here the transport is an Expo
// DOM component, so the WebView ref and the message envelope are gone and
// `extendEditorInstance` takes only the send function.

import type {AnyExtension, Editor} from '@tiptap/core';

interface BridgeExtension<T = any, E = any, M = any> {
    name: string;
    tiptapExtension?: AnyExtension;
    tiptapExtensionDeps?: AnyExtension[];
    /** Answers a command sent to the editor. */
    onBridgeMessage?: (editor: Editor, message: M, sendMessageBack: (message: M) => void) => boolean;
    /** The results of every bridge are merged into the published state. */
    extendEditorState?: (editor: Editor) => T;
    /**
     * The commands this bridge puts on the editor handle. `send` posts the
     * bridge message, which `onBridgeMessage` answers.
     */
    extendEditorInstance?: (send: (message: M) => void) => E;
    extendCSS?: string | undefined;
    config?: any;
    extendConfig?: any;
}

type CreateTenTapBridgeArgs<T = any, E = any, M = any> = Omit<
    BridgeExtension<T, E, M> & {forceName?: string},
    | 'name'
    | 'sendMessage'
    | 'configureExtension'
    | 'configureTiptapExtensionsOnRunTime'
    | 'configureCSS'
    | 'extendExtension'
    | 'clone'
>;

const isDefined = <V>(value: V | null | undefined): value is V => value !== null && value !== undefined;

class BridgeExtension<T = any, E = any, M = any> {
    constructor({
        forceName,
        tiptapExtension,
        tiptapExtensionDeps,
        onBridgeMessage,
        extendEditorState,
        extendEditorInstance,
        extendCSS,
        config,
        extendConfig,
    }: CreateTenTapBridgeArgs<T, E, M>) {
        if (!tiptapExtension) {
            this.name = forceName || 'BridgeExtension';
        } else {
            this.name = Array.isArray(tiptapExtension)
                ? tiptapExtension.map((e) => e.name).join('+')
                : tiptapExtension.name;
        }

        this.tiptapExtension = tiptapExtension;
        this.tiptapExtensionDeps = tiptapExtensionDeps;
        this.onBridgeMessage = onBridgeMessage;
        this.extendEditorState = extendEditorState;
        this.extendEditorInstance = extendEditorInstance;
        this.extendCSS = extendCSS;
        this.config = config;
        this.extendConfig = extendConfig;
    }

    /** Returns a copy, so a configured bridge never changes the shared instance. */
    clone(): BridgeExtension<T, E, M> {
        return new BridgeExtension<T, E, M>({
            ...this,
            forceName: this.name,
        });
    }

    /** Options passed to the tiptap extension's `configure`. */
    configureExtension(config: any) {
        const cloned = this.clone();
        cloned.config = config;
        return cloned;
    }

    configureCSS(css: string) {
        const cloned = this.clone();
        cloned.extendCSS = css;
        return cloned;
    }

    /** Config passed to the tiptap extension's `extend`. */
    extendExtension(config: any) {
        const cloned = this.clone();
        cloned.extendConfig = config;
        return cloned;
    }

    /**
     * The tiptap extensions this bridge contributes, with the native
     * `config`/`extendConfig` applied. Pure: the bridge itself is never
     * modified, so calling it on every render does not stack configurations
     * (#309). CSS-only bridges contribute nothing.
     *
     * The signature matches 1.0.1, so subclasses that override it the 1.0 way
     * (returning `[this.tiptapExtension, ...deps]`, which may hold `undefined`)
     * keep compiling. Callers must skip `undefined` entries.
     */
    configureTiptapExtensionsOnRunTime(config?: unknown, extendConfig?: unknown): (AnyExtension | undefined)[] {
        let extension = this.tiptapExtension;
        if (extension && config) {
            extension = extension.configure(config);
        }
        if (extension && extendConfig) {
            extension = extension.extend(extendConfig);
        }
        return [extension, ...(this.tiptapExtensionDeps ?? [])].filter(isDefined);
    }
}
export default BridgeExtension;
