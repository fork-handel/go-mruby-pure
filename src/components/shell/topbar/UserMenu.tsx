import {Screens} from '@plaatfm/core/constants';
import {useServerUrl} from '@plaatfm/core/context/server';
import Drop from '@plaatfm/ui/Drop';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {navigateToAccount, navigateToScreen} from '@plaatfm/core/utils/navigation';

/** Confirms sign-out in the /dialog route — see state/dialogs.ts. */
/** Port of UserMenu.vue: avatar toggle, account links, log in / log out. */
export default function UserMenu() {
    const serverUrl = useServerUrl();
    const signedIn = !!serverUrl;

    return (
        <Drop
            label='My account'
            toggle={
                <GtkBox className='h-8 w-8 items-center justify-center'>
                    <GtkLabel className=''>{signedIn ? 'ME' : '?'}</GtkLabel>
                </GtkBox>
            }
        >
            {(close) => (
                <>
                    <Item
                        label='Preferences'
                        onPress={() => {
                            close();
                            navigateToAccount();
                        }}
                    />
                    {signedIn ? (
                        <Item
                            label='Log out'
                            onPress={() => {
                                close();
                                navigateToScreen(Screens.SIGN_OUT);
                            }}
                        />
                    ) : (
                        <Item
                            label='Log in'
                            onPress={() => {
                                close();
                                navigateToScreen(Screens.SERVER);
                            }}
                        />
                    )}
                </>
            )}
        </Drop>
    );
}

function Item({label, onPress}: {label: string; onPress: () => void}) {
    return (
        <GtkButton accessibilityRole='button' onPress={onPress} className='px-4 py-3'>
            <GtkLabel className=''>{label}</GtkLabel>
        </GtkButton>
    );
}
