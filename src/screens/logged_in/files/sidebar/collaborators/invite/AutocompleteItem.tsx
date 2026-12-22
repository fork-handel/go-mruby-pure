import type {Candidate} from '@/screens/logged_in/files/sidebar/collaborators/invite/InviteCollaboratorForm';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {useServerUrl} from '@plaatfm/core/context/server';
import {cn} from '@plaatfm/ui/cn';
import {getUserPhotoSource} from '@plaatfm/core/client/useWebdavSource';

/** AutocompleteItem.vue's `highlight`: the matched run, in bold. */
function Highlighted({text, term}: {text: string; term?: string}) {
    const at = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
    if (at < 0 || !term) return <>{text}</>;

    return (
        <>
            {text.slice(0, at)}
            <GtkLabel className={cn('')}>{text.slice(at, at + term.length)}</GtkLabel>
            {text.slice(at + term.length)}
        </>
    );
}

/**
 * web-app-files/src/components/SideBar/Shares/Collaborators/InviteCollaborator/AutocompleteItem.vue:
 * one row in the recipient search results. Dropped versus web: the
 * external-issuer line, which Candidate carries no federation info for.
 */
export default function AutocompleteItem({item, term}: {item: Candidate; term?: string}) {
    const serverUrl = useServerUrl();
    const source = item.id && serverUrl ? getUserPhotoSource(serverUrl, item.id) : undefined;
    return (
        <AdwActionRow
            className='px-0'
            prefix={
                item.type === 'group' ? (
                    <GtkBox className={cn('size-8 items-center justify-center')}>
                        <GtkImage name='users' className={cn('')} />
                    </GtkBox>
                ) : (
                    <AdwAvatar name={item.displayName} size={32} source={source} />
                )
            }
            title={<Highlighted text={item.displayName} term={term} />}
            subtitle={item.mail}
        />
    );
}
