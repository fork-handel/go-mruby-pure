import type {
  FileReadTextRequest, FileReadBytesRequest, FileWriteTextRequest, FileRefreshRequest,
  DialogOpenRequest, PickerSaveAsRequest, PickerSaveAsResponse, SessionCredentialsResponse,
  NavigatePreviewRequest, ServerChangedPayload, WebConfigChangedPayload, UserChangedPayload,
} from "@plaatfm/extension-system/bus";

/**
 * The bus messages this extension speaks. Declaration merging into the
 * bus interfaces in @plaatfm/extension-system/bus — this file is the
 * complete list of calls it makes and topics it receives.
 */

// No bus messages: mounted by the preview shell with MediaFile props (see index.ts).

import type { MediaFile } from "@plaatfm/extension-system";
export type { MediaFile };
