import {useEffect} from 'react';
import ResourceConflictModal, {type ResolveConflict} from '@/components/logged_in/modals/ResourceConflictModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@/store/dialogs_store';
import {navigateBack} from '@/utils/navigation';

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
