import { useLocalSearchParams } from "expo-router";
import AdwStatusPage from "@plaatfm/ui/AdwStatusPage";

import { Tasks } from "@/screens/tasks/Tasks";
import { VIEWS } from "@/utils/tasks/views";

/** One Vikunja view by id (inbox, today, scheduled, labels, pinboard, all-items, repeating, completed). */
export default function TasksViewRoute() {
  const { view } = useLocalSearchParams<{ view: string }>();

  if (!view || !VIEWS.some((v) => v.id === view)) {
    return (
      <AdwStatusPage
        title="Unknown view"
        description={`No Tasks view “${view ?? ""}”.`}
      />
    );
  }

  return <Tasks view={view} />;
}
