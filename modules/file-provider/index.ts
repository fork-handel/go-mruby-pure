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
  remove(identifier: string): Promise<void>;
};

/** iOS only; `null` everywhere else. */
export default requireOptionalNativeModule<FileProviderDomain>("FileProviderDomain");
