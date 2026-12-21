import type {
  FileReadTextRequest, FileReadBytesRequest, FileWriteTextRequest, FileRefreshRequest,
  DialogOpenRequest, PickerSaveAsRequest, PickerSaveAsResponse, SessionCredentialsResponse,
  NavigatePreviewRequest, ServerChangedPayload, WebConfigChangedPayload, UserChangedPayload,
} from "@plaatfm/extension-system/bus";

/**
 * Host side of the bus vocabulary: every method the application
 * provides (handlers in busHandlers.ts) and every topic it publishes.
 * Extension packages re-declare, in their own messages.d.ts, exactly
 * the subset they call/receive — declaration merging makes the bus
 * typed per package, with no unknown fallback.
 */
declare module "@plaatfm/extension-system/bus" {
  interface ExtensionBusRequests {
    "file.readText": { request: FileReadTextRequest; response: string };
    "file.readBytes": { request: FileReadBytesRequest; response: ArrayBuffer };
    "file.writeText": { request: FileWriteTextRequest; response: boolean };
    "file.refresh": { request: FileRefreshRequest; response: unknown };
    "user.me": { request: undefined; response: boolean };
    "dialog.open": { request: DialogOpenRequest; response: string | null };
    "picker.saveAs": { request: PickerSaveAsRequest; response: PickerSaveAsResponse };
    "session.credentials": { request: undefined; response: SessionCredentialsResponse };
    "navigate.preview": { request: NavigatePreviewRequest; response: boolean };
  }

  interface ExtensionBusTopics {
    "server.changed": ServerChangedPayload;
    "webConfig.changed": WebConfigChangedPayload;
    "user.changed": UserChangedPayload;
  }
}

export {};
