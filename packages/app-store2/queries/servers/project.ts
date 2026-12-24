import { Q } from "@nozbe/watermelondb";
import type { Database, Model, Query } from "@nozbe/watermelondb";
import { of as of$ } from "rxjs";
import { switchMap } from "rxjs/operators";

import { MM_TABLES } from "@/constants/database";
import type VikunjaProjectModel from "@/database/models/project";

const { PROJECT } = MM_TABLES.SERVER;

/** Read side for Vikunja projects. */

export const getProjectById = async (
  database: Database,
  projectId: string,
): Promise<VikunjaProjectModel | undefined> => {
  try {
    return await database.get<VikunjaProjectModel>(PROJECT).find(projectId);
  } catch {
    return undefined;
  }
};

export const observeProject = (database: Database, projectId: string) =>
  database
    .get<VikunjaProjectModel>(PROJECT)
    .query(Q.where("id", projectId), Q.take(1))
    .observe()
    .pipe(
      switchMap((
        result,
      ) => (result.length ? result[0].observe() : of$(undefined))),
    );

export const queryAllProjects = (
  database: Database,
): Query<VikunjaProjectModel> =>
  database.get<VikunjaProjectModel>(PROJECT).query(Q.sortBy("position", Q.asc));

export const observeProjects = (database: Database) =>
  queryAllProjects(database).observeWithColumns([
    "title",
    "position",
    "is_favorite",
  ]);

export const queryFavoriteProjects = (
  database: Database,
): Query<VikunjaProjectModel> =>
  database.get<VikunjaProjectModel>(PROJECT).query(
    Q.where("is_favorite", true),
  );

/** Projects by exact title (the Inbox is the project titled "inbox"). */
export const queryProjectsByTitle = (
  database: Database,
  title: string,
): Query<VikunjaProjectModel> =>
  database.get<VikunjaProjectModel>(PROJECT).query(
    Q.where("title", title),
    Q.take(1),
  );

export const observeProjectIdByTitle = (database: Database, title: string) =>
  queryProjectsByTitle(database, title)
    .observe()
    .pipe(
      switchMap((
        result,
      ) => (result.length ? result[0].observe() : of$(undefined))),
    );

export const prepareDeleteProject = async (
  project: VikunjaProjectModel,
): Promise<Model[]> => [
  project.prepareDestroyPermanently(),
];
