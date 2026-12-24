import type { Database, Model, Query } from '@nozbe/watermelondb';
import type { Observable } from 'rxjs';

import type VikunjaLabelModel from '@/database/models/label';

/** Read side for labels. Skeleton only — see `queries/servers/task.ts`. */

export const getLabelById = async (database: Database, labelId: string): Promise<VikunjaLabelModel | undefined> => {
  throw new Error('Not implemented: queries/servers/label.getLabelById');
};

export const observeLabel = (database: Database, labelId: string): Observable<VikunjaLabelModel | undefined> => {
  throw new Error('Not implemented: queries/servers/label.observeLabel');
};

export const queryAllLabels = (database: Database): Query<VikunjaLabelModel> => {
  throw new Error('Not implemented: queries/servers/label.queryAllLabels');
};

export const observeLabels = (database: Database): Observable<VikunjaLabelModel[]> => {
  throw new Error('Not implemented: queries/servers/label.observeLabels');
};

export const prepareDeleteLabel = async (label: VikunjaLabelModel): Promise<Model[]> => {
  throw new Error('Not implemented: queries/servers/label.prepareDeleteLabel');
};
