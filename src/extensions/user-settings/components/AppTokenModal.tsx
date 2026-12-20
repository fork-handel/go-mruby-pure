import { useState } from "react";
import AdwDialog from "@/components/adw/AdwDialog";
import AdwButtonRow from "@/components/adw/AdwButtonRow";
import AdwEntryRow from "@/components/adw/AdwEntryRow";
import AdwPreferencesGroup from "@/components/adw/AdwPreferencesGroup";
import AdwActionRow from "@/components/adw/AdwActionRow";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";

export default function AppTokenModal({
  onCreate,
  onClose,
}: {
  onCreate: (label: string, expiresAt: Date) => Promise<{ token: string; expiresAt: string }>;
  onClose: () => void;
}) {
  const [label, setLabel] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [created, setCreated] = useState<{ token: string; expiresAt: string } | null>(null);
  const [error, setError] = useState("");

  const parsedExpiry = expiryDate ? new Date(expiryDate) : undefined;
  const confirmDisabled = !label.trim() || !parsedExpiry || Number.isNaN(parsedExpiry.getTime());

  async function handleCreate() {
    if (confirmDisabled || !parsedExpiry) return;
    try {
      const result = await onCreate(label.trim(), parsedExpiry);
      setCreated(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create app token");
    }
  }

  if (created) {
    return (
      <AdwDialog title="App token created" onClose={onClose} contentWidth={420}>
        <GtkBox className="gap-4 p-4">
          <GtkLabel className="text-window-fg-color">
            Your app token has been successfully created. This is the only time it will be displayed, so please make sure to copy it now.
          </GtkLabel>
          <AdwPreferencesGroup>
            <AdwActionRow title="Token" subtitle={created.token} subtitleLines={2} />
            <AdwActionRow title="Expires on" subtitle={new Date(created.expiresAt).toLocaleDateString()} />
          </AdwPreferencesGroup>
          <AdwPreferencesGroup>
            <AdwButtonRow title="Close" suggested onPress={onClose} />
          </AdwPreferencesGroup>
        </GtkBox>
      </AdwDialog>
    );
  }

  return (
    <AdwDialog title="Create app token" onClose={onClose} contentWidth={420}>
      <GtkBox className="gap-4 p-4">
        <AdwPreferencesGroup>
          <AdwEntryRow title="Note" value={label} onChangeText={setLabel} />
          <AdwEntryRow title="Expiration date" value={expiryDate} onChangeText={setExpiryDate} />
        </AdwPreferencesGroup>
        {error ? <GtkLabel className="text-error-color text-[12px]">{error}</GtkLabel> : null}
        <AdwPreferencesGroup>
          <AdwButtonRow title="Create" suggested disabled={confirmDisabled} onPress={() => void handleCreate()} />
        </AdwPreferencesGroup>
      </GtkBox>
    </AdwDialog>
  );
}
