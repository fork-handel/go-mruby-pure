import GtkBox from '@plaatfm/ui/GtkBox';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import AdwButtonRow from '@plaatfm/ui/AdwButtonRow';

export default function SuccessView({onContinue}: {onContinue: () => void}) {
    return (
        <GtkBox className='flex-1 px-6 py-6' testID='success.screen'>
            <AdwStatusPage
                icon='circle-check'
                title='Account Connected'
                titleTestID='Account Connected'
                description='OpenCloud account is ready.'
                testID='success.status'
            >
                <GtkBox className='w-full gap-3 pt-2'>
                    <GtkBox className='w-full overflow-hidden'>
                        <AdwButtonRow title='Continue' onPress={onContinue} suggested testID='Continue' />
                    </GtkBox>
                </GtkBox>
            </AdwStatusPage>
        </GtkBox>
    );
}
