import {useState} from 'react';
import AdwAlertDialog from '@/components/adw/AdwAlertDialog';
import GtkCheckButton from '@/components/adw/GtkCheckButton';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

export type ResolveStrategy = 'KEEP_BOTH' | 'MERGE' | 'REPLACE' | 'SKIP';
export type ResolveConflict = {strategy: ResolveStrategy; doForAllConflicts: boolean};

/**
 * Port of web-pkg/src/components/Modals/ResourceConflictModal.vue: "a file
 * with this name already exists" during upload/move/copy.
 */
export default function ResourceConflictModal({
    resourceName,
    isFolder,
    conflictCount,
    suggestMerge = true,
    separateSkipHandling = false,
    confirmSecondaryTextOverwrite,
    onResolve,
}: {
    resourceName: string;
    isFolder: boolean;
    /** More than one lets the user apply the choice to every remaining conflict. */
    conflictCount: number;
    suggestMerge?: boolean;
    separateSkipHandling?: boolean;
    confirmSecondaryTextOverwrite?: string;
    onResolve: (result: ResolveConflict) => void;
}) {
    const [applyToAll, setApplyToAll] = useState(false);

    const checkboxLabel = !separateSkipHandling
        ? `Apply to all ${conflictCount} conflicts`
        : isFolder
          ? `Apply to all ${conflictCount} folders`
          : `Apply to all ${conflictCount} files`;

    const message = isFolder
        ? `Folder with name »${resourceName}« already exists.`
        : `File with name »${resourceName}« already exists.`;

    const secondaryText = confirmSecondaryTextOverwrite || 'Replace';

    const resolve = (strategy: ResolveStrategy) => {
        onResolve({strategy, doForAllConflicts: applyToAll});
        setApplyToAll(false);
    };

    return (
        <AdwAlertDialog
            heading={isFolder ? 'Folder Already Exists' : 'File Already Exists'}
            body={message}
            onResponse={(id) => resolve(id as ResolveStrategy)}
            responses={[
                {id: 'SKIP', label: 'Skip'},
                {id: suggestMerge ? 'MERGE' : 'REPLACE', label: secondaryText},
                {id: 'KEEP_BOTH', label: 'Keep Both', appearance: 'suggested'},
            ]}
        >
            {conflictCount > 1 ? (
                <GtkCheckButton checked={applyToAll} label={checkboxLabel} onPress={() => setApplyToAll((v) => !v)} />
            ) : null}
        </AdwAlertDialog>
    );
}
