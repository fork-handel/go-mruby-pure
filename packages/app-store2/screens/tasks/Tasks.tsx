import { useEffect } from "react";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";
import AdwClamp from "@plaatfm/ui/AdwClamp";
import GtkLabel from "@plaatfm/ui/GtkLabel";

import { Notice } from "@/lib/wopi";
import { Labels } from "@/components/tasks/Labels";
import { TaskList } from "@/components/tasks/TaskList";
import { useHost } from "@/hooks/tasks/useHost";
import { useTasksContext } from "@/context/TasksProvider";
import { NEW_TASK, VIEWS } from "@/utils/tasks/views";

/** Tasks: the signed-in user's Vikunja, in the views of the old app (Inbox, Today, Scheduled, ...). `view` (from the [view] route) selects the initial view. */
export function Tasks({ view }: { view?: string } = {}) {
  const t = useTasksContext();
  const host = useHost(t.origin, {
    onActivate: (id) => (id === NEW_TASK ? router.push("/tasks/new-task") : t.activate(id)),
    onView: t.activate,
  });

  useEffect(() => {
    if (view && VIEWS.some((v) => v.id === view)) t.activate(view);
    // Runs when the route param changes; t.activate is re-read from the latest render then.
  }, [view]);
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
              onMove={t.move}
              reorder={current.id === "inbox"}
            />
          )}
        </AdwClamp>
      </ScrollView>
    </>
  );
}
