import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkPicture from '@plaatfm/ui/GtkPicture';
import {fontPreviewSource} from '@/screens/logged_in/admin-settings/fonts/fonts';
import type {Font} from '@plaatfm/core/types/office/font';
import {deleteFont, fetchFonts} from '@/screens/logged_in/admin-settings/fonts/fonts_actions';
import {useFonts} from '@/screens/logged_in/admin-settings/fonts/use_fonts';
import {showErrorMessage} from '@plaatfm/core/store/messages_store';
import AccountTable from '@/components/AccountTable';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';

/**
 * Ported from web-app-office-settings/src/App.vue: the font preview/delete
 * table backed by `/collaboration/fonts` (src/api/office.ts). Uploading is the
 * window's primary action (primary-action/UploadFontButton.tsx), not a button
 * on the page.
 */
export default function OfficeSettings() {
    const serverUrl = useServerUrl();
    const {fonts, loading} = useFonts();

    useDidMount(() => {
        void fetchFonts();
    });

    async function remove(font: Font) {
        try {
            await deleteFont(font);
        } catch (e) {
            showErrorMessage({title: 'Failed to delete font', desc: (e as Error).message});
        }
    }

    if (loading && fonts.length === 0) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }

    return (
        <GtkBox className='flex-1 p-4'>
            <AccountTable fields={['Name', 'Preview', 'Version', 'Designer', '']} showHead>
                {fonts.map((font) => (
                    <GtkBox key={font.family} className='flex-row items-center gap-2 border-b py-2'>
                        <GtkLabel testID={font.family} className='flex-1'>
                            {font.family}
                        </GtkLabel>
                        <GtkBox className='flex-1'>
                            {serverUrl ? (
                                <GtkPicture
                                    source={fontPreviewSource(serverUrl, font)}
                                    className='h-8 w-24'
                                    resizeMode='contain'
                                    accessibilityLabel={`${font.family} preview`}
                                />
                            ) : null}
                        </GtkBox>
                        <GtkLabel className='flex-1'>{font.version}</GtkLabel>
                        <GtkLabel className='flex-1'>{font.designer}</GtkLabel>
                        <GtkButton
                            accessibilityRole='button'
                            testID={`Delete ${font.family}`}
                            accessibilityLabel={`Delete ${font.family}`}
                            onPress={() => remove(font)}
                            className='px-2 py-1'
                        >
                            <GtkImage name='trash-2' className='' />
                        </GtkButton>
                    </GtkBox>
                ))}
            </AccountTable>

            {!fonts.length ? (
                <AdwStatusPage
                    icon='type'
                    compact
                    title='No fonts uploaded yet.'
                    titleTestID='No fonts uploaded yet.'
                />
            ) : null}
        </GtkBox>
    );
}
