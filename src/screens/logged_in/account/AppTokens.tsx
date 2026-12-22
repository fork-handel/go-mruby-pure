import {useState} from 'react';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwButtonRow from '@plaatfm/ui/AdwButtonRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';

export type AppToken = {
    token: string;
    label?: string;
    created_date: string;
    expiration_date: string;
};

const TOKENS_TO_DISPLAY = 5;

export default function AppTokens({
    tokens,
    authAppServiceDisabled = false,
    onCreate,
    onDelete,
}: {
    tokens: AppToken[];
    authAppServiceDisabled?: boolean;
    onCreate: () => void;
    onDelete: (token: AppToken) => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const visible = expanded ? tokens : tokens.slice(0, TOKENS_TO_DISPLAY);

    if (authAppServiceDisabled) {
        return (
            <GtkScrolledWindow className='flex-1'>
                <GtkBox className='w-full max-w-[760px] flex-1 gap-6 self-center px-4 pb-10 pt-4'>
                    <AdwPreferencesGroup title='App tokens'>
                        <AdwActionRow
                            title='App tokens are not available'
                            subtitle='The auth-app service is not running. Please contact an administrator.'
                        />
                    </AdwPreferencesGroup>
                </GtkBox>
            </GtkScrolledWindow>
        );
    }

    return (
        <GtkScrolledWindow className='flex-1'>
            <GtkBox className='w-full max-w-[760px] flex-1 gap-6 self-center px-4 pb-10 pt-4'>
                <AdwPreferencesGroup title='App tokens'>
                    <AdwActionRow
                        title='New app token'
                        subtitle='Create a token for apps and scripts'
                        activatable
                        onPress={onCreate}
                    />
                    {!tokens.length ? (
                        <AdwActionRow
                            title='No app tokens found'
                            subtitle='Create a new app token and it will show up here'
                        />
                    ) : (
                        visible.map((item) => (
                            <AdwActionRow
                                key={item.token}
                                title={item.label || 'Unnamed token'}
                                subtitle={`Created ${new Date(item.created_date).toLocaleDateString()} · Expires ${new Date(item.expiration_date).toLocaleDateString()}`}
                                suffix={<AdwButtonRow title='Delete' destructive onPress={() => onDelete(item)} />}
                            />
                        ))
                    )}
                </AdwPreferencesGroup>
                {tokens.length > TOKENS_TO_DISPLAY ? (
                    <AdwPreferencesGroup>
                        <AdwButtonRow
                            title={expanded ? 'Show less' : 'Show more'}
                            onPress={() => setExpanded(!expanded)}
                        />
                    </AdwPreferencesGroup>
                ) : null}
            </GtkBox>
        </GtkScrolledWindow>
    );
}
