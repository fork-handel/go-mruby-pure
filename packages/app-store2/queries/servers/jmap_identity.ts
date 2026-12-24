import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapIdentityModel from "@/database/models/jmap_identity";

/** Read side for JMAP JmapIdentitys. Skeleton — see `queries/servers/sync_state.ts`. */

export const getJmapIdentityById = async (
  database: Database,
  id: string,
): Promise<JmapIdentityModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_identity.getJmapIdentityById",
  );
};

export const observeJmapIdentity = (
  database: Database,
  id: string,
): Observable<JmapIdentityModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_identity.observeJmapIdentity",
  );
};

export const queryAllJmapIdentitys = (
  database: Database,
): Query<JmapIdentityModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_identity.queryAllJmapIdentitys",
  );
};

export const observeJmapIdentitys = (
  database: Database,
): Observable<JmapIdentityModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_identity.observeJmapIdentitys",
  );
};

export const prepareDeleteJmapIdentity = async (
  row: JmapIdentityModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_identity.prepareDeleteJmapIdentity",
  );
};
