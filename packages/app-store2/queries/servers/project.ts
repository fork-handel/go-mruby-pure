import type { Database, Model, Query } from '@nozbe/watermelondb';
import type { Observable } from 'rxjs';

import type VikunjaProjectModel from '@/database/models/project';

/** Read side for projects. Skeleton only — see `queries/servers/task.ts`. */

export const getProjectById = async (database: Database, projectId: string): Promise<VikunjaProjectModel | undefined> => {
  throw new Error('Not implemented: queries/servers/project.getProjectById');
};

export const observeProject = (database: Database, projectId: string): Observable<VikunjaProjectModel | undefined> => {
  throw new Error('Not implemented: queries/servers/project.observeProject');
};

export const queryAllProjects = (database: Database): Query<VikunjaProjectModel> => {
  throw new Error('Not implemented: queries/servers/project.queryAllProjects');
};

export const observeProjects = (database: Database): Observable<VikunjaProjectModel[]> => {
  throw new Error('Not implemented: queries/servers/project.observeProjects');
};

export const queryFavoriteProjects = (database: Database): Query<VikunjaProjectModel> => {
  throw new Error('Not implemented: queries/servers/project.queryFavoriteProjects');
};

export const prepareDeleteProject = async (project: VikunjaProjectModel): Promise<Model[]> => {
  throw new Error('Not implemented: queries/servers/project.prepareDeleteProject');
};
