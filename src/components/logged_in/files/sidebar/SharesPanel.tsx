import type {Resource} from '@/api/rest/webdav';
import type {Candidate} from '@/components/logged_in/files/sidebar/collaborators/invite/InviteCollaboratorForm';
import FileShares from '@/components/logged_in/files/sidebar/FileShares';
import SpaceMembers from '@/components/logged_in/files/sidebar/SpaceMembers';
import FileLinks from '@/components/logged_in/files/sidebar/links/FileLinks';
import GtkBox from '@plaatfm/ui/GtkBox';

/**
 * web-app-files/src/components/SideBar/Shares/SharesPanel.vue: the sidebar
 * panel host for sharing — a loading spinner, then either SpaceMembers or
 * FileShares, then FileLinks. Wire this in via
 * src/components/files/sidebar/panels.ts, the same way FileDetails/FileActions
 * are registered as a `SideBarPanel`.
 */
export default function SharesPanel({
    driveId,
    itemId,
    isFolder = true,
    showSpaceMembers = false,
    showLinks = false,
    canShare = false,
    canCreateLinks = false,
    currentUserId,
    candidates,
    resource,
}: {
    driveId: string;
    itemId?: string;
    isFolder?: boolean;
    showSpaceMembers?: boolean;
    showLinks?: boolean;
    canShare?: boolean;
    canCreateLinks?: boolean;
    currentUserId?: string;
    /** See collaborators/invite/InviteCollaboratorForm.tsx: no search endpoint exists yet. */
    candidates: Candidate[];
    /** Threaded to FileShares' InviteCollaboratorForm for CopyPrivateLink. */
    resource?: Resource;
}) {
    return (
        <GtkBox className='gap-4'>
            {showSpaceMembers ? (
                <SpaceMembers
                    driveId={driveId}
                    canManage={canShare}
                    currentUserId={currentUserId}
                    candidates={candidates}
                />
            ) : (
                <FileShares
                    driveId={driveId}
                    itemId={itemId}
                    isFolder={isFolder}
                    canShare={canShare}
                    currentUserId={currentUserId}
                    candidates={candidates}
                    resource={resource}
                    isLocked={resource?.locked}
                />
            )}
            {showLinks ? <FileLinks driveId={driveId} itemId={itemId} canCreateLinks={canCreateLinks} /> : null}
        </GtkBox>
    );
}
