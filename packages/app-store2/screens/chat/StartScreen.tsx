import {useMemo, useState} from 'react';
import {ScrollView, View} from 'react-native';
import AdwClamp from '@plaatfm/ui/AdwClamp';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwSwitchRow from '@plaatfm/ui/AdwSwitchRow';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {engineCryptoLimitation} from 'react-native-matrix/crypto';

interface StartScreenProps {
    userId: string;
    onStart: (encrypted: boolean) => void;
}

/** Signed in already (the launch did it); what is left is whether to start with end-to-end encryption, which a session decides once. */
export function StartScreen({userId, onStart}: StartScreenProps) {
    const [encrypted, setEncrypted] = useState(false);
    // Asked once, before the switch is drawn: a switch that turns on and changes nothing is a silent no-op.
    const cryptoLimitation = useMemo(() => engineCryptoLimitation(), []);

    return (
        <ScrollView className='flex-1 bg-window-bg-color' contentContainerClassName='items-center p-6'>
            <AdwClamp>
                <View className='gap-4'>
                    <AdwPreferencesGroup title={userId}>
                        <AdwSwitchRow
                            title='End-to-end encryption'
                            subtitle={
                                cryptoLimitation
                                    ? `Unavailable on this device: ${cryptoLimitation}.`
                                    : 'Room keys are kept in this browser only; clearing its data loses them.'
                            }
                            value={encrypted && !cryptoLimitation}
                            onValueChange={setEncrypted}
                            disabled={Boolean(cryptoLimitation)}
                        />
                    </AdwPreferencesGroup>
                    <GtkButton variant='suggested-action' onPress={() => onStart(encrypted && !cryptoLimitation)}>
                        <GtkLabel>Open chats</GtkLabel>
                    </GtkButton>
                </View>
            </AdwClamp>
        </ScrollView>
    );
}
