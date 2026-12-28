import { requireOptionalNativeModule } from "expo";

type FileProviderDomain = {
  /**
   * Re-adding an existing identifier is how a domain is renamed: it rebuilds
   * the domain with the new display name. Renaming by removing and re-adding
   * would drop the domain's materialized files, Recents and bookmarks.
   */
  add(identifier: string, displayName: string): Promise<void>;
  /** The domains the system currently has. */
  list(): Promise<{ identifier: string; displayName: string }[]>;
  takeWatchOpen?(server: string): Promise<{drive: string; path: string} | null>;
  addListener(event: "watchOpenFile", listener: () => void): {remove(): void};
  publishWatch(snapshot: Record<string, unknown>): void;
  resume(identifier: string): Promise<void>;
  remove(identifier: string): Promise<void>;
};

/** iOS only; `null` everywhere else. */
export default requireOptionalNativeModule<FileProviderDomain>("FileProviderDomain");
