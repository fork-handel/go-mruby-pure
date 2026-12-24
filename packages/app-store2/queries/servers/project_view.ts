import {Q} from '@nozbe/watermelondb';
import type {Database, Model, Query} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import type {Observable} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {MM_TABLES} from '@/constants/database';
import type VikunjaProjectViewModel from '@/database/models/project_view';

const {PROJECT_VIEW} = MM_TABLES.SERVER;

/** Read side for project views. */

export const getProjectViewById = async (
    database: Database,
    projectViewId: string,
): Promise<VikunjaProjectViewModel | undefined> => {
    try {
        return await database.get<VikunjaProjectViewModel>(PROJECT_VIEW).find(projectViewId);
    } catch {
        return undefined;
    }
};

export const observeProjectView = (
    database: Database,
    projectViewId: string,
): Observable<VikunjaProjectViewModel | undefined> =>
    database
        .get<VikunjaProjectViewModel>(PROJECT_VIEW)
        .query(Q.where('id', projectViewId), Q.take(1))
        .observe()
        .pipe(switchMap((views) => (views.length ? views[0].observe() : of$(undefined))));

export const queryViewsInProject = (database: Database, projectId: string): Query<VikunjaProjectViewModel> =>
    database
        .get<VikunjaProjectViewModel>(PROJECT_VIEW)
        .query(Q.where('project_id', Number(projectId)), Q.sortBy('position', Q.asc));

export const observeViewsInProject = (database: Database, projectId: string): Observable<VikunjaProjectViewModel[]> =>
    queryViewsInProject(database, projectId).observeWithColumns([
        'title',
        'view_kind',
        'position',
        'default_bucket_id',
        'done_bucket_id',
    ]);

/** The project's own-order view (`view_kind = 'list'`), as `client/tasks/api.listView` picks it. */
export const queryListViewInProject = (database: Database, projectId: string): Query<VikunjaProjectViewModel> =>
    database
        .get<VikunjaProjectViewModel>(PROJECT_VIEW)
        .query(Q.where('project_id', Number(projectId)), Q.where('view_kind', 'list'), Q.take(1));

export const prepareDeleteProjectView = async (view: VikunjaProjectViewModel): Promise<Model[]> => [
    view.prepareDestroyPermanently(),
];
