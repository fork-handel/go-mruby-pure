import GtkBox from '@/components/adw/GtkBox';
import AdwStatusPage from '@/components/adw/AdwStatusPage';
import AdwButtonRow from '@/components/adw/AdwButtonRow';
import GtkLabel from '@/components/adw/GtkLabel';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkImage from '@/components/adw/GtkImage';
import {BRAND_RUST} from '@/constants';

type Mode = 'waiting' | 'completing' | 'error';

export default function AuthView({
    mode,
    signingIn,
    errorMessage,
    onCancel,
    onRetry,
    onCopyLink,
}: {
    mode: Mode;
    signingIn: boolean;
    errorMessage?: string | null;
    onCancel: () => void;
    onRetry: () => void;
    onCopyLink?: () => void;
}) {
    if (mode === 'error') {
        return (
            <GtkBox className='flex-1 px-6 py-6' testID='sso.redirect_url'>
                <AdwStatusPage
                    icon='circle-alert'
                    title='Could not sign in'
                    titleTestID='mobile.oauth.switch_to_browser.error_title'
                    descriptionTestID='mobile.oauth.switch_to_browser.error_description'
                    description={errorMessage || 'Sign-in failed.'}
                >
                    <GtkBox className='w-full gap-3 pt-2'>
                        <GtkBox className='w-full overflow-hidden'>
                            <AdwButtonRow title='Try Again' onPress={onRetry} suggested testID='Try Again' />
                        </GtkBox>
                        <GtkBox className='w-full overflow-hidden'>
                            <AdwButtonRow title='Cancel' onPress={onCancel} testID='Cancel' />
                        </GtkBox>
                    </GtkBox>
                </AdwStatusPage>
            </GtkBox>
        );
    }

    const isCompleting = mode === 'completing' || (mode === 'waiting' && !signingIn);

    return (
        <GtkBox className='flex-1 px-6 py-6' testID='sso.redirect_url'>
            <AdwStatusPage
                icon={isCompleting ? 'refresh-cw' : 'globe'}
                title={isCompleting ? 'Completing sign-in' : 'Sign In'}
                titleTestID={isCompleting ? 'mobile.oauth.success.title' : 'mobile.oauth.switch_to_browser.title'}
                descriptionTestID={isCompleting ? 'mobile.oauth.success.description' : 'mobile.oauth.switch_to_browser'}
                description={
                    isCompleting
                        ? 'Authorization received. Completing sign-in…'
                        : 'Sign in to OpenCloud with your browser'
                }
            >
                <GtkBox className='w-full items-center gap-4 pt-2'>
                    <AdwSpinner size='large' color={BRAND_RUST} />
                    <GtkLabel className='text-center'>
                        {isCompleting ? 'Completing sign-in…' : 'Waiting for authorization in your browser…'}
                    </GtkLabel>

                    <GtkBox className='w-full gap-2 pt-2'>
                        {!isCompleting && onCopyLink ? (
                            <GtkBox className='w-full overflow-hidden'>
                                <AdwButtonRow
                                    title='Copy Link'
                                    testID='Copy Link'
                                    onPress={onCopyLink}
                                    startIcon={<GtkImage name='copy' size={16} />}
                                />
                            </GtkBox>
                        ) : null}
                        <GtkBox className='w-full overflow-hidden'>
                            <AdwButtonRow title='Cancel' onPress={onCancel} testID='Cancel' />
                        </GtkBox>
                    </GtkBox>
                </GtkBox>
            </AdwStatusPage>
        </GtkBox>
    );
}
