import {useState} from 'react';
import type {Candidate} from '@/components/logged_in/files/sidebar/collaborators/invite/InviteCollaboratorForm';
import FileShares from '@/components/logged_in/files/sidebar/FileShares';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkSearchBar from '@plaatfm/ui/GtkSearchBar';
import {cn} from '@plaatfm/ui/cn';

/**
 * web-app-files/src/components/SideBar/Shares/SpaceMembers.vue: same
 * invite-form + list UI as FileShares, but for the project space's root
 * membership (`listPermissions(driveId)` with no `itemId`, i.e. the space's
 * own root permissions) rather than a specific file/folder. The filter is a
 * substring match rather than upstream's Fuse search, there being no fuse.js
 * here; what each member may do comes from `@libre.graph.permissions.actions`.
 */
export default function SpaceMembers({
    driveId,
    canManage = false,
    currentUserId,
    candidates,
}: {
    driveId: string;
    canManage?: boolean;
    currentUserId?: string;
    candidates: Candidate[];
}) {
    const [filterTerm, setFilterTerm] = useState('');

    return (
        <GtkBox className={cn('gap-2')}>
            <GtkSearchBar
                value={filterTerm}
                onChangeText={setFilterTerm}
                placeholder='Filter members'
                className={cn('w-full')}
            />

            <FileShares
                driveId={driveId}
                itemId={undefined}
                canShare={canManage}
                currentUserId={currentUserId}
                candidates={candidates}
                isSpaceShare
                inviteLabel='Add members'
                inviteSaveLabel='Add'
                heading='Members'
                filterTerm={filterTerm}
            />
        </GtkBox>
    );
}
