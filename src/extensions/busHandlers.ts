import { extensionBus, ok, err, bridgeBusTopic } from "@plaatfm/extension-system/bus";
import { fetchFileBytes, fetchFileContent, saveFileContent } from "@/commands/remote/file";
import { fetchResourcesByPath } from "@/commands/remote/resource";
import { fetchMe } from "@/commands/remote/user";
import { openDialogRoute } from "@/store/dialogs_store";
import { pickSaveAs } from "@/store/pickers_store";
import { getWebConfigSubject } from "@/store/web_config_store";
import { observeCurrentUser } from "@/queries/servers/user";
import { getServerCredentials } from "@/init/credentials";
import { navigateToPreview } from "@/utils/navigation";
import DatabaseManager from "@/database/manager";
import { distinctUntilChanged, map } from "rxjs/operators";
import { queryAllActiveServers } from "@/queries/app/servers";

/**
 * Host side of the extension bus: the application's @/actions layer,
 * exposed to extensions as bus methods. Extensions never import
 * @/actions (or @/queries / @/api below it) directly — this file is
 * the one place that wiring lives, and every handler resolves the
 * active server here so extensions don't need to know it.
 *
 * File bytes cross this in-process bus as ArrayBuffer references —
 * no serialization, no copying (external iframes never carry file
 * data over the bus at all: regular apps don't reference files, and
 * external preview editors talk to their server directly).
 */
export function registerBusHandlers() {
  const offs = [
    extensionBus.handle("file.readText", async ({ driveId, path }: { driveId: string; path: string }) => {
      const serverUrl = await DatabaseManager.getActiveServerUrl();
      if (!serverUrl) return err(new Error("No active server"));
      const { content, error } = await fetchFileContent(serverUrl, driveId, path);
      return error ? err(error) : ok(content ?? "");
    }),
    extensionBus.handle("file.readBytes", async ({ driveId, path }: { driveId: string; path: string }) => {
      const serverUrl = await DatabaseManager.getActiveServerUrl();
      if (!serverUrl) return err(new Error("No active server"));
      const { bytes, error } = await fetchFileBytes(serverUrl, driveId, path);
      if (error) return err(error);
      return bytes ? ok(bytes) : err(new Error("No bytes returned")); 
    }),
    extensionBus.handle(
      "file.writeText",
      async ({ driveId, path, content, mime, etag, overwrite }: {
        driveId: string; path: string; content: string; mime?: string; etag?: string; overwrite?: boolean;
      }) => {
        const serverUrl = await DatabaseManager.getActiveServerUrl();
        if (!serverUrl) return err(new Error("No active server"));
        const { error } = await saveFileContent(serverUrl, driveId, path, content, mime ?? "text/plain", {
          ...(etag ? { etag } : {}),
          ...(overwrite ? { overwrite } : {}),
        });
        return error ? err(error) : ok(true);
      },
    ),
    extensionBus.handle("file.refresh", async ({ driveId, path }: { driveId: string; path: string }) => {
      const serverUrl = await DatabaseManager.getActiveServerUrl();
      if (!serverUrl) return err(new Error("No active server"));
      return ok(await fetchResourcesByPath(serverUrl, driveId, path));
    }),
    extensionBus.handle("user.me", async () => {
      const serverUrl = await DatabaseManager.getActiveServerUrl();
      if (!serverUrl) return err(new Error("No active server"));
      await fetchMe(serverUrl);
      return ok(true);
    }),
    extensionBus.handle("dialog.open", async ({ screen }: { screen: string }) => {
      return ok(await openDialogRoute(screen as never));
    }),
    extensionBus.handle(
      "picker.saveAs",
      async ({ driveId, path, defaultName }: { driveId: string; path: string; defaultName: string }) => {
        return ok(await pickSaveAs(driveId, path, defaultName));
      },
    ),
    extensionBus.handle("session.credentials", async () => {
      const serverUrl = await DatabaseManager.getActiveServerUrl();
      if (!serverUrl) return err(new Error("No active server"));
      return ok((await getServerCredentials(serverUrl)) ?? null);
    }),
    extensionBus.handle("navigate.preview", async ({ driveAlias, path }: { driveAlias: string; path: string }) => {
      navigateToPreview(driveAlias, path);
      return ok(true);
    }),
  ];

  // Reactive state, bridged from the host's own observables: extensions
  // subscribe to topics, never to stores/queries directly. Topics are
  // replay subjects on the bus, so late subscribers get the current
  // value immediately.
  //
  // The active server is itself an observable (the app DB's servers
  // query, most-recently-active first): subscribing to it publishes
  // `server.changed` now and on every server switch, and re-bridges
  // the per-server topics (webConfig, user) against the new server.
  let perServerOffs: (() => void)[] = [];
  const bridgeServer = (serverUrl: string) => {
    for (const off of perServerOffs) off();
    perServerOffs = [];
    if (!serverUrl) return;
    perServerOffs.push(
      bridgeBusTopic(
        extensionBus,
        "webConfig.changed",
        getWebConfigSubject(serverUrl).pipe(
          distinctUntilChanged(
            (a, b) => a.yjsServerUrl === b.yjsServerUrl && a.copilotRuntimeUrl === b.copilotRuntimeUrl,
          ),
          map((s) => ({ yjsServerUrl: s.yjsServerUrl, copilotRuntimeUrl: s.copilotRuntimeUrl })),
        ),
      ),
    );
    const database = DatabaseManager.serverDatabases[serverUrl]?.database;
    if (database) {
      perServerOffs.push(
        bridgeBusTopic(
          extensionBus,
          "user.changed",
          observeCurrentUser(database).pipe(map((me) => ({ displayName: me?.displayName }))),
        ),
      );
    }
  };
  const serversQuery = queryAllActiveServers();
  if (serversQuery) {
    const sub = serversQuery
      .observe()
      .pipe(
        map((records) => records[0]?.url ?? ""),
        distinctUntilChanged(),
      )
      .subscribe((serverUrl) => {
        extensionBus.publish("server.changed", serverUrl);
        bridgeServer(serverUrl);
      });
    offs.push(() => {
      sub.unsubscribe();
      for (const off of perServerOffs) off();
    });
  } else {
    // App DB not ready at registration: one-shot publish of whatever
    // server is active by the time the async lookup resolves.
    void DatabaseManager.getActiveServerUrl().then((serverUrl) => {
      if (!serverUrl) return;
      extensionBus.publish("server.changed", serverUrl);
      bridgeServer(serverUrl);
    });
    offs.push(() => {
      for (const off of perServerOffs) off();
    });
  }
  return () => {
    for (const off of offs) off();
  };
}
