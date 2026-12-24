import type { Database, Model, Query } from '@nozbe/watermelondb';
import type { Observable } from 'rxjs';

import type VikunjaUserModel from '@/database/models/user';

/** Read side for users (task creators/owners/assignees). Skeleton only — see `queries/servers/task.ts`. */

export const getUserById = async (database: Database, userId: string): Promise<VikunjaUserModel | undefined> => {
  throw new Error('Not implemented: queries/servers/user.getUserById');
};

export const observeUser = (database: Database, userId: string): Observable<VikunjaUserModel | undefined> => {
  throw new Error('Not implemented: queries/servers/user.observeUser');
};

export const queryAllUsers = (database: Database): Query<VikunjaUserModel> => {
  throw new Error('Not implemented: queries/servers/user.queryAllUsers');
};

export const observeUsers = (database: Database): Observable<VikunjaUserModel[]> => {
  throw new Error('Not implemented: queries/servers/user.observeUsers');
};

export const queryUsersByIds = (database: Database, userIds: string[]): Query<VikunjaUserModel> => {
  throw new Error('Not implemented: queries/servers/user.queryUsersByIds');
};

export const prepareDeleteUser = async (user: VikunjaUserModel): Promise<Model[]> => {
  throw new Error('Not implemented: queries/servers/user.prepareDeleteUser');
};
