import GtkBox from '@/components/adw/GtkBox';
import AdwStatusPage from '@/components/adw/AdwStatusPage';
import AdwButtonRow from '@/components/adw/AdwButtonRow';

export default function SuccessView({onContinue, onBack}: {onContinue: () => void; onBack: () => void}) {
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
                    <GtkBox className='w-full overflow-hidden'>
                        <AdwButtonRow title='Back' onPress={onBack} testID='Back' />
                    </GtkBox>
                </GtkBox>
            </AdwStatusPage>
        </GtkBox>
    );
}
