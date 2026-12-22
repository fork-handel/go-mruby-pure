import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import {useEffect, useMemo, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import type {ShareRole} from '@plaatfm/core/client/rest/types';
import RoleDropdown from '@/screens/logged_in/files/sidebar/collaborators/RoleDropdown';
import AutocompleteItem from '@/screens/logged_in/files/sidebar/collaborators/invite/AutocompleteItem';
import RecipientContainer from '@/screens/logged_in/files/sidebar/collaborators/invite/RecipientContainer';
import ExpirationDatepicker from '@/screens/logged_in/files/sidebar/collaborators/invite/ExpirationDatepicker';
import CopyPrivateLink from '@/screens/logged_in/files/CopyPrivateLink';
import ContextualHelper from '@/components/ContextualHelper';
import {shareInviteCollaboratorHelp} from '@/screens/logged_in/files/sidebar/contextualHelpers';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {cn} from '@plaatfm/ui/cn';
import {useServerUrl} from '@plaatfm/core/context/server';
import {invite as inviteAction} from '@plaatfm/core/commands/remote/share';
import {showErrorMessage} from '@plaatfm/core/store/messages_store';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {searchUsers} from '@plaatfm/core/commands/remote/user';
import {searchGroups} from '@plaatfm/core/commands/remote/group';

/**
 * A user or group that can be invited. The generated LibreGraph client's
 * `client.users.listUsers` / `client.groups.listGroups` search (which
 * InviteCollaboratorForm.vue's `fetchRecipientsTask` calls) has no RN
 * counterpart yet — there is no `listUsers`/`listGroups`/search endpoint in
 * src/api. Until that exists, the candidate pool is passed in as a prop by
 * the caller rather than fetched here.
 */
export type Candidate = {
    id: string;
    displayName: string;
    mail?: string;
    type: 'user' | 'group';
};

/**
 * web-app-files/src/components/SideBar/Shares/Collaborators/InviteCollaborator/InviteCollaboratorForm.vue:
 * search box + selected-recipient chips, a role picker and a Share button.
 * Searches the server as you type (`fetchRecipientsTask`), filtered by the
 * share-type chips. Dropped versus web: address-book contact invites, which
 * need an OpenXchange composable this app has not got.
 */
/** InviteCollaboratorForm.vue's share-type filter: who the search looks at. */
type Audience = 'all' | 'users' | 'groups';

type SearchUser = {id?: string; displayName?: string; mail?: string};
type SearchGroup = {id?: string; displayName?: string};

const AUDIENCES: {id: Audience; label: string}[] = [
    {id: 'all', label: 'All'},
    {id: 'users', label: 'Users'},
    {id: 'groups', label: 'Groups'},
];

export default function InviteCollaboratorForm({
    driveId,
    itemId,
    candidates,
    roles,
    existingRecipientIds,
    label = 'Share with people',
    saveButtonLabel = 'Share',
    resource,
    onInvited,
}: {
    driveId: string;
    itemId?: string;
    /** Seeds the list and stands in when the directory cannot be searched. */
    candidates: Candidate[];
    roles: ShareRole[];
    /** Recipient ids that already have a direct share, filtered out of results. */
    existingRecipientIds: string[];
    label?: string;
    saveButtonLabel?: string;
    /** Vue's InviteCollaboratorForm.vue `inject`s this; here it's passed down instead. */
    resource?: Resource;
    onInvited?: () => void | Promise<void>;
}) {
    const serverUrl = useServerUrl();

    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState<Candidate[]>([]);
    const [role, setRole] = useState<ShareRole | undefined>(roles[0]);
    const [expirationDateTime, setExpirationDateTime] = useState<string | null>(null);
    const [audience, setAudience] = useState<Audience>('all');
    const [users, setUsers] = useState<SearchUser[]>([]);
    const [groups, setGroups] = useState<SearchGroup[]>([]);
    const [isPending, setIsPending] = useState(false);

    // fetchRecipientsTask: the directory is searched from two characters up.
    const term = query.trim();
    const searching = term.length >= 2;

    useEffect(() => {
        if (!searching) {
            setUsers([]);
            setGroups([]);
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                if (audience !== 'groups') {
                    const {users: list, error} = await searchUsers(serverUrl, term);
                    if (error) throw error;
                    if (!cancelled) setUsers((list as SearchUser[]) ?? []);
                } else {
                    setUsers([]);
                }
                if (audience !== 'users') {
                    const {groups: list, error} = await searchGroups(serverUrl, term);
                    if (error) throw error;
                    if (!cancelled) setGroups((list as SearchGroup[]) ?? []);
                } else {
                    setGroups([]);
                }
            } catch {
                if (!cancelled) {
                    setUsers([]);
                    setGroups([]);
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [serverUrl, term, searching, audience]);

    useEffect(() => {
        if (!role && roles[0]) setRole(roles[0]);
    }, [roles, role]);

    const results = useMemo(() => {
        if (!searching) return [];
        const lowered = term.toLowerCase();
        const selectedIds = new Set(selected.map((c) => c.id));

        const found: Candidate[] = [
            ...users.map((user) => ({
                id: user.id ?? '',
                displayName: user.displayName ?? user.id ?? '',
                mail: user.mail,
                type: 'user' as const,
            })),
            ...groups.map((group) => ({
                id: group.id ?? '',
                displayName: group.displayName ?? group.id ?? '',
                type: 'group' as const,
            })),
            // The seeded list still answers when the directory is not searchable.
            ...candidates.filter(
                (c) => c.displayName.toLowerCase().includes(lowered) || c.mail?.toLowerCase().includes(lowered),
            ),
        ];

        const seen = new Set<string>();
        return found.filter((candidate) => {
            if (seen.has(candidate.id)) return false;
            seen.add(candidate.id);
            if (audience === 'users' && candidate.type !== 'user') return false;
            if (audience === 'groups' && candidate.type !== 'group') return false;
            return !selectedIds.has(candidate.id) && !existingRecipientIds.includes(candidate.id);
        });
    }, [audience, candidates, existingRecipientIds, groups, searching, selected, term, users]);

    const isValid = selected.length > 0 && !!role;

    async function share() {
        if (!isValid || !role?.id) return;
        setIsPending(true);
        try {
            const res = await inviteAction(
                serverUrl,
                driveId,
                itemId,
                selected.map((c) => ({objectId: c.id, '@libre.graph.recipient.type': c.type})),
                [role.id],
                expirationDateTime ?? undefined,
            );
            if ('error' in res) {
                // Surface the refusal instead of silently keeping the selection:
                // upstream's form reports the server's own explanation.
                showErrorMessage({title: 'Failed to share', desc: getFullErrorMessage(res.error)});
                return;
            }
            setSelected([]);
            setQuery('');
            setExpirationDateTime(null);
            await onInvited?.();
        } finally {
            setIsPending(false);
        }
    }

    return (
        <GtkBox>
            <GtkBox className='mb-1.5 flex-row items-center justify-between px-1'>
                <GtkBox className='flex-row items-center gap-1'>
                    <GtkLabel className=''>{label}</GtkLabel>
                    <ContextualHelper
                        title={shareInviteCollaboratorHelp.title}
                        text={shareInviteCollaboratorHelp.text}
                    />
                </GtkBox>
                {resource ? <CopyPrivateLink resource={resource} /> : null}
            </GtkBox>

            {selected.length > 0 ? (
                <GtkBox className='mb-2 flex-row flex-wrap'>
                    {selected.map((recipient) => (
                        <RecipientContainer
                            key={recipient.id}
                            recipient={recipient}
                            onDeselect={(r) => setSelected((prev) => prev.filter((p) => p.id !== r.id))}
                        />
                    ))}
                </GtkBox>
            ) : null}

            <GtkEntry
                value={query}
                onChangeText={setQuery}
                placeholder='Search'
                autoCapitalize='none'
                className='border px-3 py-2'
            />

            {/* InviteCollaboratorForm.vue's share-type filter. */}
            <GtkBox className='mt-1.5 flex-row gap-1'>
                {AUDIENCES.map(({id, label: chip}) => (
                    <GtkButton
                        key={id}
                        accessibilityRole='button'
                        accessibilityState={{selected: audience === id}}
                        onPress={() => setAudience(id)}
                        className={cn('px-3 py-1', audience === id ? '' : '')}
                    >
                        <GtkLabel className={cn('', audience === id ? '' : '')}>{chip}</GtkLabel>
                    </GtkButton>
                ))}
            </GtkBox>

            {results.length > 0 ? (
                <GtkBox className='mt-1 border'>
                    {results.map((item) => (
                        <GtkButton
                            key={item.id}
                            accessibilityRole='button'
                            onPress={() => {
                                setSelected((prev) => [...prev, item]);
                                setQuery('');
                            }}
                            className='px-2'
                        >
                            <AutocompleteItem item={item} term={term} />
                        </GtkButton>
                    ))}
                </GtkBox>
            ) : query.trim().length >= 2 ? (
                <AdwStatusPage icon='user-search' compact title='No users or groups found.' className='py-3' />
            ) : null}

            {/* The pane is 360px: role and Share share one row, and whichever
          wraps must not sit under the chips above it. */}
            <GtkBox className='mt-2 flex-row items-center justify-between gap-2'>
                <GtkBox className='min-w-0 flex-1 flex-row'>
                    <RoleDropdown roles={roles} selectedRoleId={role?.id} onChange={setRole} />
                </GtkBox>

                <GtkBox className='shrink-0 flex-row items-center gap-2'>
                    {expirationDateTime ? (
                        <GtkLabel className=''>Expires {new Date(expirationDateTime).toLocaleDateString()}</GtkLabel>
                    ) : null}
                    <GtkButton
                        accessibilityRole='button'
                        disabled={!isValid || isPending}
                        onPress={share}
                        className={`rounded-lg px-4 py-2 ${isValid && !isPending ? '' : ''}`}
                    >
                        {isPending ? (
                            <AdwSpinner size='small' />
                        ) : (
                            <GtkLabel className={`text-sm ${isValid ? '' : ''}`}>{saveButtonLabel}</GtkLabel>
                        )}
                    </GtkButton>
                </GtkBox>
            </GtkBox>

            <ExpirationDatepicker currentExpirationDate={expirationDateTime} onChange={setExpirationDateTime} />
        </GtkBox>
    );
}
