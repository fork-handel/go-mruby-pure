import {useMemo, useState} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import AdwClamp from '@/components/adw/AdwClamp';
import AdwPreferencesGroup from '@/components/adw/AdwPreferencesGroup';
import AdwButtonRow from '@/components/adw/AdwButtonRow';
import AdwEntryRow from '@/components/adw/AdwEntryRow';

function isValidServerUrl(raw: string) {
    const s = raw.trim();
    if (!s) return false;
    try {
        const withScheme = /^https?:\/\//.test(s) ? s : `https://${s}`;
        const u = new URL(withScheme);
        return !!u.host && (u.protocol === 'http:' || u.protocol === 'https:');
    } catch {
        return false;
    }
}

export default function ServerView({
    onConnected,
    initialServer,
}: {
    onConnected: (serverUrl: string) => void;
    initialServer?: string;
}) {
    const [url, setUrl] = useState(initialServer || '');

    const valid = useMemo(() => isValidServerUrl(url), [url]);

    const connect = () => {
        if (!valid) return;
        const raw = url.trim();
        const normalized = /^https?:\/\//.test(raw)
            ? raw
            : `${['localhost', '127.0.0.1', '[::1]'].includes(raw.split(/[/:]/)[0]) ? 'http' : 'https'}://${raw}`;
        onConnected(normalized);
    };

    return (
        <GtkBox className='flex-1 items-center justify-center px-6 py-6' testID='server.screen'>
            <AdwClamp maximumSize={420}>
                <GtkBox className='w-full gap-4'>
                    <AdwPreferencesGroup title='Server'>
                        <AdwEntryRow
                            title='Server URL'
                            testID='Server URL'
                            value={url}
                            onChangeText={setUrl}
                            placeholder='https://cloud.example.com'
                            autoCapitalize='none'
                            autoCorrect={false}
                            keyboardType='url'
                            inputMode='url'
                            onSubmitEditing={connect}
                            error={!valid && url.trim().length > 0 ? 'Enter a valid http(s) URL.' : undefined}
                        />
                    </AdwPreferencesGroup>

                    <GtkBox className='w-full overflow-hidden'>
                        <AdwButtonRow title='Connect' onPress={connect} suggested disabled={!valid} testID='Connect' />
                    </GtkBox>
                </GtkBox>
            </AdwClamp>
        </GtkBox>
    );
}
