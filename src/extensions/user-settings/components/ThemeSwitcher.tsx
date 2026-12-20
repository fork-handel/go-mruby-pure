import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";

/**
 * Port of web-runtime/src/components/Account/ThemeSwitcher.vue — a select of
 * the available themes plus an "Auto (same as system)" option.
 *
 * There is no `src/state/theme.ts` store yet (see PORT_CHECKLIST.md — theme
 * is unported), so this takes `value`/`onChange` as props rather than reading
 * `useThemeStore()`, per the task notes ("there is no theme store yet — take
 * value/onChange as props and report it").
 */
export type ThemeOption = { id: string; label: string };

export const AUTO_THEME: ThemeOption = { id: "auto", label: "Auto (same as system)" };

export default function ThemeSwitcher({
  value,
  options,
  onChange,
}: {
  value: string;
  options: ThemeOption[];
  onChange: (id: string) => void;
}) {
  const all = [AUTO_THEME, ...options];

  return (
    <GtkBox className="gap-1">
      {all.map((option) => {
        const active = option.id === value;
        return (
          <GtkButton
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.id)}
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
