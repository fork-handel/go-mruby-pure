import { Q } from "@nozbe/watermelondb";
import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import { MM_TABLES } from "@/constants/database";
import type VikunjaBucketModel from "@/database/models/bucket";

const { BUCKET } = MM_TABLES.SERVER;

/** Read side for buckets (kanban columns of a view). */

export const getBucketById = async (
  database: Database,
  bucketId: string,
): Promise<VikunjaBucketModel | undefined> => {
  try {
    return await database.get<VikunjaBucketModel>(BUCKET).find(bucketId);
  } catch {
    return undefined;
  }
};

export const queryBucketsInView = (
  database: Database,
  projectViewId: string,
): Query<VikunjaBucketModel> =>
  database.get<VikunjaBucketModel>(BUCKET).query(
    Q.where("project_view_id", Number(projectViewId)),
    Q.sortBy("position", Q.asc),
  );

export const observeBucketsInView = (
  database: Database,
  projectViewId: string,
): Observable<VikunjaBucketModel[]> =>
  queryBucketsInView(database, projectViewId).observeWithColumns([
    "title",
    "position",
    "count",
    "limit_count",
  ]);

export const prepareDeleteBucket = async (
  bucket: VikunjaBucketModel,
): Promise<Model[]> => [bucket.prepareDestroyPermanently()];
