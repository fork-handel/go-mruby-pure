import type { Database, Model, Query } from '@nozbe/watermelondb';
import type { Observable } from 'rxjs';

import type VikunjaProjectViewModel from '@/database/models/project_view';

/** Read side for project views. Skeleton only — see `queries/servers/task.ts`. */

export const getProjectViewById = async (database: Database, projectViewId: string): Promise<VikunjaProjectViewModel | undefined> => {
  throw new Error('Not implemented: queries/servers/project_view.getProjectViewById');
};

export const observeProjectView = (database: Database, projectViewId: string): Observable<VikunjaProjectViewModel | undefined> => {
  throw new Error('Not implemented: queries/servers/project_view.observeProjectView');
};

export const queryViewsInProject = (database: Database, projectId: string): Query<VikunjaProjectViewModel> => {
  throw new Error('Not implemented: queries/servers/project_view.queryViewsInProject');
};

export const observeViewsInProject = (database: Database, projectId: string): Observable<VikunjaProjectViewModel[]> => {
  throw new Error('Not implemented: queries/servers/project_view.observeViewsInProject');
};

/** The project's own-order view (`view_kind = 'list'`), as `client/tasks/api.listView` picks it. */
export const queryListViewInProject = (database: Database, projectId: string): Query<VikunjaProjectViewModel> => {
  throw new Error('Not implemented: queries/servers/project_view.queryListViewInProject');
};

export const prepareDeleteProjectView = async (view: VikunjaProjectViewModel): Promise<Model[]> => {
  throw new Error('Not implemented: queries/servers/project_view.prepareDeleteProjectView');
};
