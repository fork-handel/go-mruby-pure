import ErrorScreen from '@/components/ErrorScreen';
import {useCallback, useEffect, useState} from 'react';
import {useLocalSearchParams} from 'expo-router';
import {Linking} from 'react-native';
import {isUnauthorized} from '@/api/error';
import {linkAuthHeaders, linkSource, listLink} from '@/api/rest/public_link';
import {getDefaultServerUrl} from '@/queries/app/servers';
import AppBar from '@/extensions/files/components/AppBar';
import PublicLinkUpload from '@/extensions/files/components/PublicLinkUpload';
import ResourceList from '@/extensions/files/components/ResourceList';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkEntry from '@/components/adw/GtkEntry';
import GtkLabel from '@/components/adw/GtkLabel';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateToPath, navigateToPublicLink} from '@/utils/navigation';
import {resolvePublicLinkTarget, type PublicLinkTarget} from '@/utils/public_link';

/**
 * Resolver route for `/s/:token` (opencloud-web's `resolvePublicLink.vue`).
 * Outside the `(logged_in)` auth guard on purpose (see src/app/_layout.tsx) —
 * this must render signed out, which is why it uses `listLink`/no bearer-token
 * queries rather than `useResources`.
 *
 * The root is probed first to decide what the link is: an upload drop zone, a
 * single file, an explicit redirect, or a folder tree to browse. Password-
 * protected links answer 401; that is a password challenge, retried with HTTP
 * Basic auth as `public` (web-pkg's client auth).
 */
export default function PublicLink(props?: {token?: string; driveAliasAndItem?: string | string[]}) {
    const params = useLocalSearchParams<{
        token: string;
        driveAliasAndItem?: string | string[];
    }>();
    // Route-sorting note: `/s/<token>` (exactly two segments) is claimed by
    // `(logged_in)/(home)/[iframeApp]/[view]` — expo-router's sortRoutes puts
    // the non-deep two-dynamic-segment pattern ahead of this deep catch-all —
    // so the credential gate and the iframe-app screen delegate here with
    // explicit props instead of params. See those files.
    const token = props?.token ?? params.token;
    const driveAliasAndItem = props?.driveAliasAndItem ?? params.driveAliasAndItem;
    const {redirectUrl} = usePropsFromParams<{redirectUrl?: string}>();
    const segments = ([] as string[]).concat(driveAliasAndItem ?? []);
    const path = '/' + segments.join('/');
    const [serverUrl, setServerUrl] = useState<string>();
    const [target, setTarget] = useState<PublicLinkTarget>();
    const [data, setData] = useState<Awaited<ReturnType<typeof listLink>> | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(false);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<unknown>(undefined);
    const [refreshKey, setRefreshKey] = useState(0);
    const [password, setPassword] = useState('');
    const [passwordDraft, setPasswordDraft] = useState('');
    const [needsPassword, setNeedsPassword] = useState(false);
    const [passwordError, setPasswordError] = useState<string | undefined>();

    useEffect(() => {
        getDefaultServerUrl().then((url) => {
            if (url) {
                setServerUrl(url);
            } else {
                setError(new Error('No server configured. Add a server first to open this link.'));
            }
        });
    }, []);

    // Probe the link root: what kind of link is this?
    useEffect(() => {
        if (!token || !serverUrl) return;
        let cancelled = false;
        listLink(serverUrl, 'public-link', token, '/', {depth: 0, password: password || undefined})
            .then(({self}) => {
                if (cancelled) return;
                // The probe authenticated (with the submitted password, when
                // set): clear the challenge instead of leaving the password
                // form up over the loaded content.
                setNeedsPassword(false);
                setPasswordError(undefined);
                const next = resolvePublicLinkTarget(self, path, redirectUrl);
                if (next.type === 'redirect') {
                    if (/^https?:\/\//.test(next.path)) {
                        void Linking.openURL(next.path);
                    } else {
                        navigateToPath(next.path, undefined, true);
                    }
                    return;
                }
                if (next.type === 'file') {
                    void Linking.openURL(
                        linkSource(serverUrl, 'public-link', token, next.path, linkAuthHeaders(password)).uri,
                    );
                    return;
                }
                setTarget(next);
            })
            .catch((e: unknown) => {
                if (cancelled) return;
                if (isUnauthorized(e)) {
                    setNeedsPassword(true);
                    if (password) setPasswordError('Incorrect password');
                } else {
                    setError(e);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [token, serverUrl, path, redirectUrl, password, refreshKey]);

    // Only a folder link needs the children list.
    useEffect(() => {
        if (target?.type !== 'browse' || !token || !serverUrl) return;
        let cancelled = false;
        setIsLoading(true);
        setIsFetching(true);
        setError(undefined);
        listLink(serverUrl, 'public-link', token, path, {password: password || undefined})
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((e: unknown) => {
                if (cancelled) return;
                if (isUnauthorized(e)) {
                    setNeedsPassword(true);
                    if (password) setPasswordError('Incorrect password');
                } else {
                    setError(e);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                    setIsFetching(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [target, token, serverUrl, path, password, refreshKey]);

    const refetch = useCallback(() => {
        setRefreshKey((k) => k + 1);
    }, []);

    const navigate = (next: string) => navigateToPublicLink('s', token, next);

    const openFile = (next: string) => {
        if (!serverUrl) return;
        void Linking.openURL(linkSource(serverUrl, 'public-link', token, next, linkAuthHeaders(password)).uri);
    };

    function submitPassword() {
        if (!passwordDraft) return;
        setPasswordError(undefined);
        setPassword(passwordDraft);
        setRefreshKey((k) => k + 1);
    }

    if (needsPassword) {
        return (
            <GtkBox className='flex-1 items-center justify-center p-8'>
                <GtkBox className='w-full max-w-sm gap-4 p-6'>
                    <GtkLabel className=''>This link is password-protected</GtkLabel>
                    <GtkLabel className=''>Enter the password you received to open this link.</GtkLabel>
                    <GtkEntry
                        value={passwordDraft}
                        onChangeText={setPasswordDraft}
                        placeholder='Password'
                        secureTextEntry
                        accessibilityLabel='Password'
                        onSubmitEditing={() => submitPassword()}
                        className='border px-3 py-2'
                    />
                    {passwordError && <GtkLabel className=''>{passwordError}</GtkLabel>}
                    <GtkButton
                        accessibilityRole='button'
                        disabled={!passwordDraft}
                        onPress={() => submitPassword()}
                        className={`self-end rounded-full px-4 py-2 ${passwordDraft ? '' : ''}`}
                    >
                        <GtkLabel className={passwordDraft ? '' : ''}>Continue</GtkLabel>
                    </GtkButton>
                </GtkBox>
            </GtkBox>
        );
    }

    if (error) {
        return <ErrorScreen error={error} />;
    }

    if (target?.type === 'upload' && serverUrl) {
        return <PublicLinkUpload serverUrl={serverUrl} token={token} password={password || undefined} />;
    }

    if (!target || (target.type === 'browse' && !data)) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }

    if (target.type !== 'browse') {
        return null;
    }

    return (
        <GtkBox className='flex-1'>
            <AppBar root={data?.self.name ?? 'Public files'} path={path} onNavigate={navigate} />
            <ResourceList
                owner={`public-link:${token}:${path}`}
                resources={data?.children ?? []}
                loading={isLoading}
                refreshing={isFetching && !isLoading}
                onRefresh={refetch}
                onOpen={(resource) => {
                    if (resource.type === 'folder') {
                        navigate(resource.path);
                        return;
                    }
                    // Public link token (plus password, if any) is the credential
                    // (see api/rest/public_link.ts).
                    openFile(resource.path);
                }}
                onAct={() => {}}
            />
        </GtkBox>
    );
}
