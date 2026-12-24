import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapEmailSubmissionModel from "@/database/models/jmap_email_submission";

/** Read side for JMAP JmapEmailSubmissions. Skeleton — see `queries/servers/sync_state.ts`. */

export const getJmapEmailSubmissionById = async (
  database: Database,
  id: string,
): Promise<JmapEmailSubmissionModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email_submission.getJmapEmailSubmissionById",
  );
};

export const observeJmapEmailSubmission = (
  database: Database,
  id: string,
): Observable<JmapEmailSubmissionModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email_submission.observeJmapEmailSubmission",
  );
};

export const queryAllJmapEmailSubmissions = (
  database: Database,
): Query<JmapEmailSubmissionModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email_submission.queryAllJmapEmailSubmissions",
  );
};

export const observeJmapEmailSubmissions = (
  database: Database,
): Observable<JmapEmailSubmissionModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email_submission.observeJmapEmailSubmissions",
  );
};

export const prepareDeleteJmapEmailSubmission = async (
  row: JmapEmailSubmissionModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email_submission.prepareDeleteJmapEmailSubmission",
  );
};
