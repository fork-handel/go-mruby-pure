import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';

export type SpaceMember = {id: string; displayName: string; isGroup?: boolean};

/**
 * components/Spaces/SideBar/MembersRoleSection.vue: one role's members, as
 * AdwActionRows. A group gets the group glyph, a person their avatar.
 */
export default function MembersRoleSection({members, term = ''}: {members: SpaceMember[]; term?: string}) {
    return (
        <>
            {members.map((member) => (
                <AdwActionRow
                    key={member.id}
                    title={highlight(member.displayName, term)}
                    prefix={
                        member.isGroup ? (
                            <GtkBox className={cn('size-[30px] items-center justify-center')}>
                                <GtkImage name='users' size={15} className={cn('')} />
                            </GtkBox>
                        ) : (
                            <AdwAvatar name={member.displayName} size={30} />
                        )
                    }
                />
            ))}
        </>
    );
}

/** Bolds the matched substring, standing in for `oc-filter-highlight`. */
function highlight(text: string, term: string) {
    if (!term.trim()) return text;
    const at = text.toLowerCase().indexOf(term.toLowerCase());
    if (at === -1) return text;

    return (
        <GtkLabel>
            {text.slice(0, at)}
            <GtkLabel className={cn('')}>{text.slice(at, at + term.length)}</GtkLabel>
            {text.slice(at + term.length)}
        </GtkLabel>
    );
}
