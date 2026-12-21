import {useState} from 'react';
import {Platform} from 'react-native';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import {allActions, type ActionContext} from '@/actions';
import {confirm, prompt} from '@/store/dialogs_store';
import {useServerUrl} from '@/context/server';
import {useActiveSelection} from '@/hooks/selection';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {navigateToPath} from '@/utils/navigation';

type EmbedOptions = {
    enabled: boolean;
    /** 'location' picks a folder, 'file' picks a file, unset attaches a copy. */
    target?: string;
    chooseFileName: boolean;
    chooseFileNameSuggestion: string;
    submitButtonTitle?: string;
    /** postMessage targetOrigin; omitted means "any origin". */
    messagesOrigin?: string;
};

/**
 * useEmbedMode()'s config options. Web reads them from the server-delivered
 * config (`options.embed.*`); this app has no such config file, so on web —
 * the only platform that can be embedded in an iframe at all — they come off
 * the query string the host page loads us with, e.g.
 * `?embed=true&embed-target=location&embed-choose-file-name=true`.
 */
function embedOptions(): EmbedOptions {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
        return {enabled: false, chooseFileName: false, chooseFileNameSuggestion: ''};
    }
    const q = new URLSearchParams(window.location.search);
    return {
        enabled: q.get('embed') === 'true',
        target: q.get('embed-target') ?? undefined,
        chooseFileName: q.get('embed-choose-file-name') === 'true',
        chooseFileNameSuggestion: q.get('embed-choose-file-name-suggestion') ?? '',
        submitButtonTitle: q.get('embed-submit-button-title') ?? undefined,
        messagesOrigin: q.get('embed-messages-origin') ?? undefined,
    };
}

/** useEmbedMode()'s postMessage: always to the parent frame, never to us. */
function postMessage(name: string, data: unknown, targetOrigin?: string) {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    window.parent.postMessage({name, data}, targetOrigin ? {targetOrigin} : {});
}

/**
 * Port of web-app-files/src/components/EmbedActions/EmbedActions.vue: the
 * Cancel / Share link(s) / Select footer shown when the app is embedded in an
 * iframe as a picker, bridging the selection back to the host page with
 * `opencloud-embed:select` / `opencloud-embed:cancel`.
 *
 * Only ever renders on web, and only when the host asked for embed mode —
 * a native build has no parent frame to post to, so this stays invisible
 * there. Mounted into the `footer` portal host by app/(logged_in)/_layout.tsx, the
 * same place Application.vue teleports it (#app-runtime-footer).
 *
 * Divergence from web: Vue's location-picker branch submits `currentFolder`
 * from the resources store, which this app keeps per-route rather than
 * globally, so the selection is what gets posted for every target.
 */
export default function EmbedActions() {
    const options = embedOptions();
    const {resources: selected} = useActiveSelection();
    const [fileName, setFileName] = useState(options.chooseFileNameSuggestion);

    if (!options.enabled) return null;
    const isLocationPicker = options.target === 'location';
    const isFilePicker = options.target === 'file';
    const nothingSelected = selected.length < 1;

    const createLinkAction = allActions().find((a) => a.id === 'create-link');
    const context: ActionContext = {
        serverUrl: useServerUrl(),
        driveId: selected[0]?.driveId ?? '',
        path: selected[0]?.path ?? '/',
        resources: selected,
        navigate: navigateToPath,
        prompt,
        confirm,
    };

    const onSelect = () => {
        postMessage(
            'opencloud-embed:select',
            options.chooseFileName ? {resources: selected, fileName} : selected,
            options.messagesOrigin,
        );
    };

    const submitLabel =
        options.submitButtonTitle ||
        (isLocationPicker ? (options.chooseFileName ? 'Save' : 'Choose') : 'Attach as copy');

    return (
        <GtkBox className='my-2 w-full flex-row flex-wrap items-center justify-between gap-2 px-4'>
            {options.chooseFileName ? (
                <GtkBox className='flex-row items-center gap-2'>
                    <GtkLabel className=''>File name</GtkLabel>
                    <GtkEntry value={fileName} onChangeText={setFileName} className='min-w-48 border px-2 py-1' />
                </GtkBox>
            ) : null}
            <GtkBox className='ml-auto flex-row items-center gap-4'>
                <GtkButton
                    onPress={() => postMessage('opencloud-embed:cancel', null, options.messagesOrigin)}
                    className='border px-3 py-2'
                >
                    <GtkLabel className=''>Cancel</GtkLabel>
                </GtkButton>
                {!isLocationPicker && !isFilePicker && createLinkAction ? (
                    <GtkButton
                        disabled={nothingSelected || !createLinkAction.isEnabled(context)}
                        onPress={() => createLinkAction.run(context)}
                        className={`rounded-md px-3 py-2 ${nothingSelected ? '' : ''}`}
                    >
                        <GtkLabel className=''>Share link(s)</GtkLabel>
                    </GtkButton>
                ) : null}
                {!isFilePicker ? (
                    <GtkButton
                        disabled={nothingSelected}
                        onPress={onSelect}
                        className={`rounded-md px-3 py-2 ${nothingSelected ? '' : ''}`}
                    >
                        <GtkLabel className=''>{submitLabel}</GtkLabel>
                    </GtkButton>
                ) : null}
            </GtkBox>
        </GtkBox>
    );
}
