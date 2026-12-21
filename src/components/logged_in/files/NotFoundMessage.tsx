import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * NotFoundMessage.vue: shown in place of the list when the resource behind
 * the current route can't be found. Web decides which recovery button to show
 * (Spaces overview / Personal / reload public link) from the active router
 * location and the space's driveType; this app has no spaces/public-link
 * routing yet, so the host passes in whichever handlers apply instead of this
 * component guessing routes itself.
 */
export default function NotFoundMessage({
    onGoHome,
    onGoToSpaces,
    onReloadPublicLink,
}: {
    onGoHome?: () => void;
    onGoToSpaces?: () => void;
    onReloadPublicLink?: () => void;
}) {
    return (
        <AdwStatusPage
            icon='cloud-off'
            title='Resource not found'
            description='We went looking everywhere, but were unable to find the selected resource.'
        >
            <GtkBox className='mt-2 flex-row gap-4'>
                {onGoToSpaces ? (
                    <GtkButton onPress={onGoToSpaces}>
                        <GtkLabel className=''>Go to »Spaces Overview«</GtkLabel>
                    </GtkButton>
                ) : null}
                {onGoHome ? (
                    <GtkButton onPress={onGoHome}>
                        <GtkLabel className=''>Go to »Personal« page</GtkLabel>
                    </GtkButton>
                ) : null}
                {onReloadPublicLink ? (
                    <GtkButton onPress={onReloadPublicLink}>
                        <GtkLabel className=''>Reload public link</GtkLabel>
                    </GtkButton>
                ) : null}
            </GtkBox>
        </AdwStatusPage>
    );
}
