import type { Database, Model, Query } from '@nozbe/watermelondb';
import type { Observable } from 'rxjs';

import type VikunjaBucketModel from '@/database/models/bucket';

/** Read side for buckets (kanban columns of a view). Skeleton only — see `queries/servers/task.ts`. */

export const getBucketById = async (database: Database, bucketId: string): Promise<VikunjaBucketModel | undefined> => {
  throw new Error('Not implemented: queries/servers/bucket.getBucketById');
};

export const queryBucketsInView = (database: Database, projectViewId: string): Query<VikunjaBucketModel> => {
  throw new Error('Not implemented: queries/servers/bucket.queryBucketsInView');
};

export const observeBucketsInView = (database: Database, projectViewId: string): Observable<VikunjaBucketModel[]> => {
  throw new Error('Not implemented: queries/servers/bucket.observeBucketsInView');
};

export const prepareDeleteBucket = async (bucket: VikunjaBucketModel): Promise<Model[]> => {
  throw new Error('Not implemented: queries/servers/bucket.prepareDeleteBucket');
};
