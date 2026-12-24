import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapVacationResponseModel from "@/database/models/jmap_vacation_response";

/** Read side for JMAP JmapVacationResponses. Skeleton — see `queries/servers/sync_state.ts`. */

export const getJmapVacationResponseById = async (
  database: Database,
  id: string,
): Promise<JmapVacationResponseModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_vacation_response.getJmapVacationResponseById",
  );
};

export const observeJmapVacationResponse = (
  database: Database,
  id: string,
): Observable<JmapVacationResponseModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_vacation_response.observeJmapVacationResponse",
  );
};

export const queryAllJmapVacationResponses = (
  database: Database,
): Query<JmapVacationResponseModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_vacation_response.queryAllJmapVacationResponses",
  );
};

export const observeJmapVacationResponses = (
  database: Database,
): Observable<JmapVacationResponseModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_vacation_response.observeJmapVacationResponses",
  );
};

export const prepareDeleteJmapVacationResponse = async (
  row: JmapVacationResponseModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_vacation_response.prepareDeleteJmapVacationResponse",
  );
};
