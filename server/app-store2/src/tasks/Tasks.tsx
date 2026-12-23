import { useEffect } from "react";
import { ScrollView, View } from "react-native";
import AdwClamp from "@plaatfm/ui/AdwClamp";
import GtkLabel from "@plaatfm/ui/GtkLabel";

import type { Store } from "../wopi";
import { Notice } from "../wopi";
import { Labels } from "./Labels";
import { NewTask } from "./NewTask";
import { TaskList } from "./TaskList";
import { useHost } from "./useHost";
import { useTasks } from "./useTasks";
import { VIEWS } from "./views";

/** Tasks: the signed-in user's Vikunja, in the views of the old app (Inbox, Today, Scheduled, ...). */
export function Tasks({ store }: { store: Store }) {
  const t = useTasks(store.token);
  const host = useHost(store.postMessageOrigin || "*", {
    onActivate: t.activate,
    onView: t.activate,
  });
  const current = VIEWS.find((v) => v.id === t.view)!;

  // The host's url never moves, so it cannot tell which sidebar entry is current: say so.
  useEffect(() => host.setActive(t.view), [t.view]);

  if (t.error && !t.ready)
    return <Notice title="Tasks" description={t.error} />;
  if (!t.ready) return null;

  return (
    <>
      <ScrollView
        className="flex-1 bg-window-bg-color"
        contentContainerClassName="items-center p-6"
      >
        <AdwClamp>
          {t.error ? <GtkLabel color="error">{t.error}</GtkLabel> : null}
          <View className="mb-4">
            <GtkLabel variant="title-2">{current.label}</GtkLabel>
          </View>
          {current.id === "labels" ? (
            <Labels labels={t.labels} />
          ) : (
            <TaskList
              title={current.label}
              tasks={t.tasks}
              onToggle={t.toggle}
              onPin={t.pin}
            />
          )}
        </AdwClamp>
      </ScrollView>
      {t.adding ? <NewTask onAdd={t.add} onClose={t.closeAdd} /> : null}
    </>
  );
}
