import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useState} from 'react';
import {distinctUntilChanged, map} from 'rxjs/operators';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import AdwComboRow from '@plaatfm/ui/AdwComboRow';
import AdwPreferencesGroup from '@plaatfm/ui/AdwPreferencesGroup';
import AdwSwitchRow from '@plaatfm/ui/AdwSwitchRow';
import ContextualHelper from '@/components/ContextualHelper';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkScrolledWindow from '@plaatfm/ui/GtkScrolledWindow';
import {useAbilities} from '@/hooks/abilities';
import {setViewMode, setWebDavDetails, type ViewMode} from '@plaatfm/core/store/prefs_store';
import {usePrefs} from '@/hooks/prefs';
import {APP_FILES_FOLDER_VIEWS_FOLDER} from '@plaatfm/extension-system/extension-points';
import {useExtensionPoint} from '@/extensions/points';
import {saveThemePreference} from '@plaatfm/core/commands/local/preference';
import {getThemeNameFromPreferences, type ThemeName} from '@plaatfm/core/context/theme';
import {queryThemePreferences} from '@plaatfm/core/queries/servers/preference';
import {showErrorMessage, showMessage} from '@plaatfm/core/store/messages_store';
import {Screens} from '@plaatfm/core/constants';
import {navigateToScreen} from '@plaatfm/core/utils/navigation';
import {useServerUrl} from '@plaatfm/core/context/server';
import {exportPersonalData, fetchMe} from '@plaatfm/core/commands/remote/user';
import {getDavUrl, getOwnPhotoSource} from '@plaatfm/core/client/useWebdavSource';
import {observeCurrentUser} from '@plaatfm/core/queries/servers/user';
import useDidMount from '@plaatfm/ui/useDidMount';
import {cn} from '@plaatfm/ui/cn';

import type {Database} from '@nozbe/watermelondb';
import type UserModel from '@plaatfm/core/database/models/server/user';

type Props = {
    me?: UserModel;
    themeName?: ThemeName;
};

const THEMES = [
    {id: 'system', label: 'System'},
    {id: 'light', label: 'Light'},
    {id: 'dark', label: 'Dark'},
];

const PASSWORD_HELP = {
    title: 'Your password',
    text: ['Changing it signs out every other device after a few minutes.'],
};

/**
 * accountLayout.vue's six routes as one AdwPreferencesPage.
 *
 * Vue gives information, preferences, calendar, GDPR, apps and app-tokens a
 * route each, every one of them a three-column table whose headers are
 * "Preference name / description / value". None of that is an Adwaita
 * pattern: a setting is a row, and the groups are the only headings.
 */
function Account({me, themeName}: Props) {
    const serverUrl = useServerUrl();
    const {webDavDetails, viewMode} = usePrefs();
    const {roleName} = useAbilities(serverUrl);
    const {folderView} = useExtensionPoint(APP_FILES_FOLDER_VIEWS_FOLDER);
    const [exporting, setExporting] = useState(false);

    useDidMount(() => {
        if (serverUrl) {
            void fetchMe(serverUrl);
        }
    });

    // accountInformation.vue's profile is a read-only table: the server's
    // PatchMe rejects self-service displayName/mail changes (403), identity is
    // managed by the sign-in provider. No editable profile fields here.

    const caldav = serverUrl ? getDavUrl(serverUrl, '/calendars') : '';
    const carddav = serverUrl ? getDavUrl(serverUrl, '/addressbooks') : '';

    function copy(value: string, what: string) {
        try {
            void navigator.clipboard?.writeText(value);
            showMessage({title: `${what} copied`});
        } catch {
            showErrorMessage({title: `Could not copy the ${what}`});
        }
    }

    async function exportData() {
        if (!me?.id || !serverUrl) return;
        setExporting(true);
        try {
            const {error} = await exportPersonalData(serverUrl, me.id);
            if (error) throw error;
            showMessage({title: 'Export requested', desc: 'It is written to your personal space.'});
        } catch (e) {
            showErrorMessage({title: 'Could not request the export', desc: (e as Error).message});
        } finally {
            setExporting(false);
        }
    }

    return (
        <GtkScrolledWindow contentContainerClassName={cn('items-center p-4')}>
            <GtkBox className={cn('w-full max-w-[640px] gap-5')}>
                <GtkBox className={cn('items-center gap-2 py-2')}>
                    <AdwAvatar
                        name={me?.displayName ?? '?'}
                        size={72}
                        source={serverUrl ? getOwnPhotoSource(serverUrl) : undefined}
                    />
                    <GtkLabel className={cn('')}>{me?.displayName ?? ''}</GtkLabel>
                    {me?.mail ? <GtkLabel className={cn('')}>{me.mail}</GtkLabel> : null}
                </GtkBox>

                <AdwPreferencesGroup title='Profile'>
                    <AdwActionRow
                        title='Username'
                        suffix={
                            <Value testID={me?.onPremisesSamAccountName ?? me?.id ?? ''}>
                                {me?.onPremisesSamAccountName ?? me?.id ?? ''}
                            </Value>
                        }
                    />
                    <AdwActionRow
                        title='Display name'
                        suffix={<Value testID={me?.displayName ?? ''}>{me?.displayName ?? ''}</Value>}
                    />
                    <AdwActionRow
                        title='Email'
                        suffix={
                            <Value testID={me?.mail ?? 'No email has been set up'}>
                                {me?.mail ?? 'No email has been set up'}
                            </Value>
                        }
                    />
                    {roleName ? <AdwActionRow title='Role' suffix={<Value>{roleName}</Value>} /> : null}
                </AdwPreferencesGroup>

                <AdwPreferencesGroup title='Appearance'>
                    <AdwComboRow
                        title='Theme'
                        subtitle='Follow the system, or pick one'
                        testID='Theme'
                        options={THEMES}
                        selectedId={themeName}
                        onSelect={(id) => void saveThemePreference(serverUrl, id as ThemeName)}
                    />
                    {folderView.length ? (
                        <AdwComboRow
                            title='Default folder view'
                            subtitle='How a folder opens in the file browser'
                            options={folderView.map((view) => ({id: view.name, label: view.label}))}
                            selectedId={viewMode}
                            onSelect={(id) => setViewMode(id as ViewMode)}
                        />
                    ) : null}
                    <AdwSwitchRow
                        title='Show WebDAV details'
                        subtitle='Adds the WebDAV path and URL to the details panel'
                        value={webDavDetails}
                        onValueChange={setWebDavDetails}
                    />
                </AdwPreferencesGroup>

                <AdwPreferencesGroup
                    title='Security'
                    suffix={<ContextualHelper title={PASSWORD_HELP.title} text={PASSWORD_HELP.text} />}
                >
                    <AdwActionRow
                        title='Password'
                        subtitle='Change the password you sign in with'
                        testID='Password'
                        onPress={() => navigateToScreen(Screens.EDIT_PASSWORD)}
                        suffix={
                            <GtkImage
                                name='chevron-right'
                                size={16}
                                className={cn('text-window-fg-color opacity-[var(--dim-opacity)]')}
                            />
                        }
                    />
                </AdwPreferencesGroup>

                <AdwPreferencesGroup title='Calendar & contacts'>
                    <AdwActionRow
                        title='CalDAV'
                        subtitle={caldav}
                        suffix={<Copy onPress={() => copy(caldav, 'CalDAV address')} label='Copy CalDAV address' />}
                    />
                    <AdwActionRow
                        title='CardDAV'
                        subtitle={carddav}
                        suffix={<Copy onPress={() => copy(carddav, 'CardDAV address')} label='Copy CardDAV address' />}
                    />
                </AdwPreferencesGroup>

                <AdwPreferencesGroup title='Your data'>
                    <AdwActionRow
                        title='Export personal data'
                        subtitle='Written to your personal space, per §20 GDPR'
                        suffix={
                            <GtkButton
                                disabled={exporting || !me?.id}
                                testID='Export personal data'
                                onPress={exportData}
                                accessibilityLabel='Export personal data'
                                className={cn('px-3 py-1.5')}
                            >
                                <GtkLabel className={cn('')}>{exporting ? 'Requesting…' : 'Export'}</GtkLabel>
                            </GtkButton>
                        }
                    />
                </AdwPreferencesGroup>

                <AdwPreferencesGroup title='Session'>
                    <AdwActionRow
                        title='Log out'
                        subtitle={me?.mail ? `Signed in as ${me.mail}` : 'End this session'}
                        suffix={
                            <GtkButton
                                onPress={() => navigateToScreen(Screens.SIGN_OUT)}
                                accessibilityLabel='Log out'
                                className={cn('px-3 py-1.5')}
                            >
                                <GtkLabel className={cn('')}>Log out</GtkLabel>
                            </GtkButton>
                        }
                    />
                </AdwPreferencesGroup>
            </GtkBox>
        </GtkScrolledWindow>
    );
}

function Value({children, testID}: {children: string; testID?: string}) {
    return (
        <GtkLabel testID={testID} numberOfLines={1} variant='dim-label' className={cn('max-w-[220px]')}>
            {children}
        </GtkLabel>
    );
}

function Copy({onPress, label}: {onPress: () => void; label: string}) {
    return (
        <GtkButton
            onPress={onPress}
            accessibilityLabel={label}
            className={cn('size-[34px] items-center justify-center rounded-[9px] p-0')}
        >
            <GtkImage name='copy' size={16} className={cn('text-window-fg-color opacity-[var(--dim-opacity)]')} />
        </GtkButton>
    );
}

const enhanced = withObservables([], ({database}: {database: Database}) => ({
    me: observeCurrentUser(database),
    themeName: queryThemePreferences(database)
        .observeWithColumns(['value'])
        .pipe(map(getThemeNameFromPreferences), distinctUntilChanged()),
}));

export default withDatabase(enhanced(Account));
