import NetworkManager from '@/managers/network_manager';
import {moveTaskLocally} from '@/commands/local/task';
import {fetchTask} from '@/commands/remote/task';
import {listView} from '@/client/tasks/api';
import {logError} from '@/utils/log';
import {type Move, positionForMove} from '@/utils/tasks/tree';

/** Apply a Planify-style tree move optimistically, then persist its relation and view position. */
export async function executeTaskMove(dbKey: string, move: Move): Promise<void> {
    const id = move.task.id!;
    const position = positionForMove(move);
    const local = await moveTaskLocally(dbKey, {
        taskId: String(id),
        parentTaskId: move.parent === null ? null : String(move.parent),
        position,
    });
    if (local.error) return;

    try {
        const client = NetworkManager.getClient(dbKey);
        if (move.oldParent !== move.parent) {
            await client.reparent(id, move.oldParent, move.parent);
        }
        if (position !== undefined) {
            const project = await client.inbox();
            const view = project && listView(project);
            if (!view?.id) throw new Error('Inbox list view is unavailable');
            await client.reposition(id, view.id, position);
        }
    } catch (error) {
        logError('Failed executeTaskMove', error);
    } finally {
        // A move can partially succeed on the server. Read back its canonical relation and position.
        await fetchTask(dbKey, id);
    }
}
