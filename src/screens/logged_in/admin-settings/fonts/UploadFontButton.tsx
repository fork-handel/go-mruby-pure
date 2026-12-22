import {Platform} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import type {File as FsFile} from 'expo-file-system';
import {cacheFile} from '@/screens/logged_in/files/ResourceUpload';
import {useState} from 'react';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {uploadFont} from '@/screens/logged_in/admin-settings/fonts/fonts_actions';
import {showErrorMessage} from '@plaatfm/core/store/messages_store';

/**
 * Web: react-native-web renders to a real DOM, so a hidden
 * `<input type="file" accept=".ttf,.otf" multiple>` created with
 * `document.createElement` and `.click()`-ed gets the native picker — same
 * trick as `pickFiles` in files/ResourceUpload.tsx, just scoped to font
 * mime-types here instead of reused (that helper takes no `accept` filter).
 * Native: expo-document-picker's system picker, copied into the cache under
 * the picked name (ResourceUpload.tsx's `cacheFile`) so the upload can stream
 * it off disk. No type filter there: Android often reports fonts as
 * application/octet-stream, and the server rejects what isn't a font.
 */
async function pickFontFiles(): Promise<(File | FsFile)[]> {
    if (Platform.OS !== 'web') {
        const result = await DocumentPicker.getDocumentAsync({multiple: true});
        if (result.canceled) return [];
        return result.assets.map((asset) => cacheFile(asset.uri, asset.name));
    }
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.ttf,.otf';
        input.multiple = true;
        input.onchange = () => resolve(input.files ? Array.from(input.files) : []);
        input.click();
    });
}

/** App.vue's font picker, as the window's primary action on the Fonts screen. */
export default function UploadFontButton() {
    const [pending, setPending] = useState(false);
    const disabled = pending;

    async function pickAndUpload() {
        const files = await pickFontFiles();
        if (!files.length) return;
        setPending(true);
        try {
            for (const file of files) {
                try {
                    await uploadFont(file);
                } catch (e) {
                    showErrorMessage({title: 'Failed to update fonts', desc: (e as Error).message});
                }
            }
        } finally {
            setPending(false);
        }
    }

    return (
        <GtkButton
            accessibilityRole='button'
            testID='Upload font'
            accessibilityLabel='Upload font'
            disabled={disabled}
            onPress={pickAndUpload}
            className={`h-8 flex-row items-center gap-[7px] rounded-lg bg-primary pl-2.5 pr-3 ${disabled ? '' : ''}`}
        >
            <GtkImage name='plus' size={16} className='' />
            <GtkLabel className=''>Upload font</GtkLabel>
        </GtkButton>
    );
}
