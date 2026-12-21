import GtkEntry from "@plaatfm/ui/GtkEntry";
import ColorField from "@plaatfm/preview-extension-remotion/components/ColorField";
import NumberField from "@plaatfm/preview-extension-remotion/components/NumberField";
import type { Animation, Layer } from "@plaatfm/preview-extension-remotion/components/document";
import GtkBox from "@plaatfm/ui/GtkBox";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import GtkButton from "@plaatfm/ui/GtkButton";

const ANIMATIONS: Animation[] = ["none", "fade", "slide-up", "scale-in", "spring-in"];
const SHAPES: Layer["shape"][] = ["rect", "circle", "triangle"];

function Segmented<T extends string>({
  value,
  options,
  onChange,
  readOnly,
}: {
  value: T;
  options: T[];
  onChange: (value: T) => void;
  readOnly?: boolean;
}) {
  return (
    <GtkBox className="flex-row flex-wrap gap-2">
      {options.map((option) => (
        <GtkButton
          key={option}
          disabled={readOnly}
          onPress={() => onChange(option)}
          className={`rounded-full border px-3 py-1.5 ${option === value ? "" : ""}`}
        >
          <GtkLabel className="">{option}</GtkLabel>
        </GtkButton>
      ))}
    </GtkBox>
  );
}

export default function LayerInspector({
  layer,
  onChange,
  readOnly,
}: {
  layer: Layer;
  onChange: (patch: Partial<Layer>) => void;
  readOnly: boolean;
}) {
  return (
    <GtkBox className="gap-3">
      <GtkBox className="gap-1.5">
        <GtkLabel className="">Name</GtkLabel>
        <GtkEntry
          value={layer.name}
          onChangeText={(text) => onChange({ name: text })}
          editable={!readOnly}
          className="border px-2 py-1.5"
        />
      </GtkBox>

      <GtkBox className="gap-1.5">
        <GtkLabel className="">Animation</GtkLabel>
        <Segmented value={layer.animation} options={ANIMATIONS} onChange={(v) => onChange({ animation: v })} readOnly={readOnly} />
      </GtkBox>

      <GtkBox className="flex-row gap-2">
        <NumberField label="Start frame" value={layer.from} onChange={(v) => onChange({ from: v })} readOnly={readOnly} />
        <NumberField label="Frames" value={layer.durationInFrames} onChange={(v) => onChange({ durationInFrames: v })} readOnly={readOnly} />
      </GtkBox>

      <GtkBox className="flex-row gap-2">
        <NumberField label="Offset X" value={layer.x} onChange={(v) => onChange({ x: v })} readOnly={readOnly} />
        <NumberField label="Offset Y" value={layer.y} onChange={(v) => onChange({ y: v })} readOnly={readOnly} />
      </GtkBox>

      {layer.kind === "text" ? (
        <>
          <GtkBox className="gap-1.5">
            <GtkLabel className="">Text</GtkLabel>
            <GtkEntry
              value={layer.text}
              onChangeText={(text) => onChange({ text })}
              editable={!readOnly}
              multiline
              numberOfLines={3}
              className="border px-2 py-1.5"
            />
          </GtkBox>
          <GtkBox className="flex-row gap-2">
            <NumberField label="Font size" value={layer.fontSize} onChange={(v) => onChange({ fontSize: v })} readOnly={readOnly} />
            <NumberField label="Weight" value={layer.fontWeight} onChange={(v) => onChange({ fontWeight: v })} readOnly={readOnly} />
          </GtkBox>
          <ColorField label="Color" value={layer.color} onChange={(v) => onChange({ color: v })} readOnly={readOnly} />
        </>
      ) : layer.kind === "image" ? (
        <>
          <GtkBox className="gap-1.5">
            <GtkLabel className="">Image URL</GtkLabel>
            <GtkEntry
              value={layer.src}
              onChangeText={(text) => onChange({ src: text })}
              editable={!readOnly}
              autoCapitalize="none"
              autoCorrect={false}
              className="border px-2 py-1.5"
            />
          </GtkBox>
          <GtkBox className="flex-row gap-2">
            <NumberField label="Width" value={layer.width} onChange={(v) => onChange({ width: v })} readOnly={readOnly} />
            <NumberField label="Height" value={layer.height} onChange={(v) => onChange({ height: v })} readOnly={readOnly} />
          </GtkBox>
        </>
      ) : (
        <>
          <GtkBox className="gap-1.5">
            <GtkLabel className="">Shape</GtkLabel>
            <Segmented value={layer.shape} options={SHAPES} onChange={(v) => onChange({ shape: v })} readOnly={readOnly} />
          </GtkBox>
          <GtkBox className="flex-row gap-2">
            <NumberField label="Width" value={layer.width} onChange={(v) => onChange({ width: v })} readOnly={readOnly} />
            <NumberField label="Height" value={layer.height} onChange={(v) => onChange({ height: v })} readOnly={readOnly} />
          </GtkBox>
          <GtkBox className="flex-row items-end gap-2">
            <ColorField label="Fill" value={layer.fill} onChange={(v) => onChange({ fill: v })} readOnly={readOnly} />
            <NumberField label="Corner radius" value={layer.radius} onChange={(v) => onChange({ radius: v })} readOnly={readOnly} />
          </GtkBox>
        </>
      )}
    </GtkBox>
  );
}
