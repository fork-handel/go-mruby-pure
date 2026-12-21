import GtkEntry from "@plaatfm/ui/GtkEntry";
import GtkBox from "@plaatfm/ui/GtkBox";
import GtkLabel from "@plaatfm/ui/GtkLabel";

export default function NumberField({
  label,
  value,
  onChange,
  readOnly,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  readOnly?: boolean;
}) {
  return (
    <GtkBox className="flex-1 gap-1.5">
      <GtkLabel className="">{label}</GtkLabel>
      <GtkEntry
        value={String(value)}
        onChangeText={(text) => {
          const next = Number(text);
          if (Number.isFinite(next)) onChange(next);
        }}
        editable={!readOnly}
        keyboardType="numeric"
        className="border px-2 py-1.5"
      />
    </GtkBox>
  );
}
