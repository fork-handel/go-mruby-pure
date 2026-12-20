import AdwDialog from '@/components/adw/AdwDialog';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkEntry from '@/components/adw/GtkEntry';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

export type ShortcutSearchResult = {id: string; name: string};

/**
 * Port of web-pkg/src/components/CreateShortcutModal.vue: create a `.url`
 * shortcut file pointing at a webpage or another resource.
 *
 * Simplifications vs. web:
 * - No `oc-drop` positioned dropdown with arrow-key navigation — search
 *   results render as a plain inline list under the URL input.
 * - No search endpoint on our side yet, so `searchResults` stays empty and
 *   `onPickResult` is a no-op in the route; URL normalization, hostname
 *   suggestion, duplicate resolution, and validation live in the route
 *   (create-shortcut.tsx), mirroring web's CreateShortcutModal.vue logic.
 */
export default function CreateShortcutModal({
    inputUrl,
    onInputUrlChange,
    urlError,
    inputFilename,
    onInputFilenameChange,
    fileNameError,
    searching = false,
    searchResults = [],
    onPickResult,
    confirmDisabled = false,
    onConfirm,
    onCancel,
}: {
    inputUrl: string;
    onInputUrlChange: (value: string) => void;
    urlError?: string;
    inputFilename: string;
    onInputFilenameChange: (value: string) => void;
    fileNameError?: string;
    searching?: boolean;
    searchResults?: ShortcutSearchResult[];
    onPickResult: (result: ShortcutSearchResult) => void;
    confirmDisabled?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return (
        <AdwDialog title='New Shortcut' onClose={onCancel} contentWidth={360}>
            <GtkBox className='gap-3 self-stretch p-4'>
                <GtkLabel className='mb-1'>
                    Webpage or file <GtkLabel>*</GtkLabel>
                </GtkLabel>
                <GtkEntry
                    testID='URL'
                    value={inputUrl}
                    onChangeText={onInputUrlChange}
                    placeholder='example.org'
                    autoCapitalize='none'
                    autoFocus
                    className='min-h-[34px] w-full rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-[13.5px] text-window-fg-color'
                />
                {urlError ? (
                    <GtkLabel className='mt-1 text-[12.5px] text-destructive-color'>{urlError}</GtkLabel>
                ) : null}

                {searching || searchResults.length ? (
                    <GtkBox className='mt-2 max-h-40 self-stretch overflow-hidden rounded-[12px] bg-card-bg-color'>
                        {searching ? (
                            <GtkBox className='items-center p-2'>
                                <AdwSpinner size='small' />
                            </GtkBox>
                        ) : (
                            searchResults.map((result) => (
                                <GtkButton
                                    key={result.id}
                                    onPress={() => onPickResult(result)}
                                    className='min-h-[40px] justify-center px-3 py-2'
                                >
                                    <GtkLabel numberOfLines={1}>{result.name}</GtkLabel>
                                </GtkButton>
                            ))
                        )}
                    </GtkBox>
                ) : null}

                {/* web: <div v-show="inputUrl || inputFilename"> — always mounted,
                    hidden only while both are empty, so clearing the name
                    (with a URL present) keeps the field present and editable. */}
                <GtkBox className={inputUrl || inputFilename ? 'mt-4' : 'mt-4 hidden'}>
                    <GtkLabel className='mb-1'>
                        Shortcut name <GtkLabel>*</GtkLabel>
                    </GtkLabel>
                    <GtkEntry
                        testID='name'
                        accessibilityLabel='Shortcut name'
                        value={inputFilename}
                        onChangeText={onInputFilenameChange}
                        className='min-h-[34px] w-full rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-[13.5px] text-window-fg-color'
                    />
                    {fileNameError ? <GtkLabel className='mt-1'>{fileNameError}</GtkLabel> : null}
                </GtkBox>

                <GtkBox className='mt-4 flex-row justify-end gap-2'>
                    <GtkButton variant='flat' onPress={onCancel}>
                        <GtkLabel>Cancel</GtkLabel>
                    </GtkButton>
                    <GtkButton
                        testID='Create'
                        variant='suggested-action'
                        disabled={confirmDisabled}
                        onPress={onConfirm}
                    >
                        <GtkLabel>Create</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        </AdwDialog>
    );
}
