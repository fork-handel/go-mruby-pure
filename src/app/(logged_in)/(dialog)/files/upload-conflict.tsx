import {useEffect} from 'react';
import ResourceConflictModal from '@/screens/logged_in/modals/ResourceConflictModal';
import type {ResolveConflict} from '@plaatfm/core/types/upload/resolve_conflict';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function UploadConflict() {
    const {resourceName, conflictCount, dialogRequestId} = usePropsFromParams<{
        resourceName: string;
        conflictCount?: number;
        dialogRequestId?: number;
    }>();

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    return (
        <ResourceConflictModal
            resourceName={resourceName ?? ''}
            isFolder={false}
            conflictCount={conflictCount ?? 1}
            suggestMerge={false}
            onResolve={(result: ResolveConflict) => {
                settleDialogRoute(dialogRequestId, result);
                void navigateBack();
            }}
        />
    );
}
