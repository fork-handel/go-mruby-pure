import GtkEntry from "@/components/adw/GtkEntry";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";

const SWATCHES = ["#0b1021", "#ffffff", "#4f8cff", "#e3436d", "#31a057", "#f2994a", "#8e5cf6"];

export default function ColorField({
  label,
  value,
  onChange,
  readOnly,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}) {
  return (
    <GtkBox className="gap-1.5">
      <GtkLabel className="">{label}</GtkLabel>
      <GtkBox className="flex-row items-center gap-2">
        <GtkBox className="size-7 border" style={{ backgroundColor: value }} />
        <GtkEntry
          value={value}
          onChangeText={onChange}
          editable={!readOnly}
          placeholder="#rrggbb"
          autoCapitalize="none"
          autoCorrect={false}
          className="flex-1 border px-2 py-1.5"
        />
      </GtkBox>
      <GtkBox className="flex-row flex-wrap gap-2">
        {SWATCHES.map((swatch) => (
          <GtkButton
            key={swatch}
            disabled={readOnly}
            accessibilityRole="radio"
            accessibilityState={{ selected: swatch === value }}
            onPress={() => onChange(swatch)}
            className={`size-6 rounded-full border ${swatch === value ? "border-2" : ""}`}
            style={{ backgroundColor: swatch }}
          />
        ))}
      </GtkBox>
    </GtkBox>
  );
}
