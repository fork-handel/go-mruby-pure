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

declare module "@plaatfm/extension-system/bus" {
  interface ExtensionBusRequests {
    "file.readText": { request: FileReadTextRequest; response: string };
    "file.writeText": { request: FileWriteTextRequest; response: boolean };
    "file.refresh": { request: FileRefreshRequest; response: unknown };
    "dialog.open": { request: DialogOpenRequest; response: string | null };
    "session.credentials": { request: undefined; response: SessionCredentialsResponse };
    "user.me": { request: undefined; response: boolean };
    "picker.saveAs": { request: PickerSaveAsRequest; response: PickerSaveAsResponse };
    "navigate.preview": { request: NavigatePreviewRequest; response: boolean };
  }
}

declare module "@plaatfm/extension-system/bus" {
  interface ExtensionBusTopics {
    "server.changed": ServerChangedPayload;
    "webConfig.changed": WebConfigChangedPayload;
    "user.changed": UserChangedPayload;
  }
}
