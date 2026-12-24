import type {User} from '@/client/tasks/types';

/** Remote user commands (Vikunja: `pkg/user/user.go`, `users-search`/`user-show`). Skeleton only — see `commands/remote/task.ts`. */

export const fetchCurrentUser = async (dbKey: string, fetchOnly = false): Promise<{user?: User; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/user.fetchCurrentUser');
};

export const fetchUser = async (
    dbKey: string,
    userId: number,
    fetchOnly = false,
): Promise<{user?: User; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/user.fetchUser');
};

export const searchUsers = async (
    dbKey: string,
    search: string,
    fetchOnly = false,
): Promise<{users?: User[]; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/user.searchUsers');
};
