import { useEffect } from "react";
import { ScrollView } from "react-native";
import { useRouter } from "expo-router";
import AdwActionRow from "@plaatfm/ui/AdwActionRow";
import AdwClamp from "@plaatfm/ui/AdwClamp";
import AdwPreferencesGroup from "@plaatfm/ui/AdwPreferencesGroup";

import config from "@/public/config.json";
import { hideBootSplash } from "@/lib/boot_splash";

/** The host's own landing page: its apps, each at its own endpoint. */
export function Home() {
  const router = useRouter();

  useEffect(hideBootSplash, []);

  const renderApp = ({ appInfo }: (typeof config.apps)[number]) => (
    <AdwActionRow
      key={appInfo.id}
      title={appInfo.name}
      onPress={() => router.push(`/${appInfo.id}` as never)}
    />
  );

  return (
    <ScrollView
      className="flex-1 bg-window-bg-color"
      contentContainerClassName="items-center p-6"
    >
      <AdwClamp>
        <AdwPreferencesGroup title="Apps">
          {config.apps.map(renderApp)}
        </AdwPreferencesGroup>
      </AdwClamp>
    </ScrollView>
  );
}
