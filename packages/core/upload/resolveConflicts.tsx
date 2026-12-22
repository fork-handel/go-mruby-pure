import type {ResolveConflict, ResolveStrategy} from '@/screens/logged_in/modals/ResourceConflictModal';
import {Screens} from '@plaatfm/core/constants';
import {openDialogRoute} from '@plaatfm/core/utils/dialogs_store';

/**
 * Prompts the upload-conflict dialog route once per name already present at
 * the upload target, honoring "apply to all" (see the modal's own
 * `doForAllConflicts`) so the rest of the batch doesn't re-prompt once the
 * user picks a strategy for everything. Dismissing the dialog skips the
 * remaining conflicts rather than uploading over them.
 */
export async function resolveUploadConflicts(names: string[]): Promise<Map<string, ResolveStrategy>> {
    const resolved = new Map<string, ResolveStrategy>();
    let forAll: ResolveStrategy | null = null;

    for (const name of names) {
        if (forAll) {
            resolved.set(name, forAll);
            continue;
        }
        const result = await openDialogRoute<ResolveConflict>(Screens.UPLOAD_CONFLICT, {
            resourceName: name,
            conflictCount: names.length,
        });
        if (!result) {
            resolved.set(name, 'SKIP');
            forAll = 'SKIP';
            continue;
        }
        const {strategy, doForAllConflicts} = result;
        if (doForAllConflicts) forAll = strategy;
        resolved.set(name, strategy);
    }

    return resolved;
}

/** Appends " (n)" before the extension until `name` is free in `taken`. */
export function dedupeName(name: string, taken: Set<string>): string {
    if (!taken.has(name)) return name;
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    for (let n = 1; ; n++) {
        const candidate = `${base} (${n})${ext}`;
        if (!taken.has(candidate)) return candidate;
    }
}
