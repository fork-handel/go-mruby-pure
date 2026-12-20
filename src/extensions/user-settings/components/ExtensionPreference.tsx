import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";

/**
 * Port of web-runtime/src/components/Account/ExtensionPreference.vue — pick a
 * default (or several) among the extensions registered for one extension
 * point, e.g. "which app opens .md files by default".
 *
 * Vue reads `extensionRegistry.requestExtensions(extensionPoint)` and an
 * `extensionPreferencesStore` for the saved selection. This repo's
 * `ExtensionPoint`/`Extension` (`src/extensions/registry.ts`) now carry the
 * same `userPreference` metadata, but the store lookup and the resolved
 * option list are still the caller's job — see account/apps.tsx, which reads
 * `useExtensions(point)` and `prefs` and passes the results in as plain
 * props here instead of handing this component an `ExtensionPoint` directly.
 */
export type ExtensionPreferenceOption = { id: string; label: string };

export default function ExtensionPreference({
  options,
  value,
  multiple = false,
  onChange,
}: {
  options: ExtensionPreferenceOption[];
  /** A single id, or an array of ids when `multiple`. */
  value: string | string[];
  multiple?: boolean;
  onChange: (value: string | string[]) => void;
}) {
  const selected = new Set(Array.isArray(value) ? value : [value]);

  function select(id: string) {
    if (!multiple) {
      onChange(id);
      return;
    }
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    onChange([...next]);
  }

  return (
    <GtkBox className="gap-1">
      {options.map((option) => {
        const active = selected.has(option.id);
        return (
          <GtkButton
            key={option.id}
            accessibilityRole={multiple ? "checkbox" : "radio"}
            accessibilityState={{ selected: active }}
            onPress={() => select(option.id)}
            className={`rounded-md px-3 py-2 ${active ? "" : ""}`}
          >
            <GtkLabel
              className={active ? "" : ""}
            >
              {option.label}
            </GtkLabel>
          </GtkButton>
        );
      })}
    </GtkBox>
  );
}
