import { Q } from "@nozbe/watermelondb";
import type { Database, Model, Query } from "@nozbe/watermelondb";
import { of as of$ } from "rxjs";
import type { Observable } from "rxjs";
import { switchMap } from "rxjs/operators";

import { MM_TABLES } from "@/constants/database";
import type VikunjaUserModel from "@/database/models/user";

const { USER } = MM_TABLES.SERVER;

/** Read side for users (task creators/owners/assignees). */

export const getUserById = async (
  database: Database,
  userId: string,
): Promise<VikunjaUserModel | undefined> => {
  try {
    return await database.get<VikunjaUserModel>(USER).find(userId);
  } catch {
    return undefined;
  }
};

export const observeUser = (
  database: Database,
  userId: string,
): Observable<VikunjaUserModel | undefined> =>
  database.get<VikunjaUserModel>(USER)
    .query(Q.where("id", userId), Q.take(1))
    .observe()
    .pipe(
      switchMap((users) => users.length ? users[0].observe() : of$(undefined)),
    );

export const queryAllUsers = (database: Database): Query<VikunjaUserModel> =>
  database.get<VikunjaUserModel>(USER).query(Q.sortBy("username", Q.asc));

export const observeUsers = (
  database: Database,
): Observable<VikunjaUserModel[]> =>
  queryAllUsers(database).observeWithColumns(["username", "name", "email"]);

export const queryUsersByIds = (
  database: Database,
  userIds: string[],
): Query<VikunjaUserModel> =>
  database.get<VikunjaUserModel>(USER).query(
    Q.where("id", Q.oneOf(userIds)),
  );

export const prepareDeleteUser = async (
  user: VikunjaUserModel,
): Promise<Model[]> => [user.prepareDestroyPermanently()];
