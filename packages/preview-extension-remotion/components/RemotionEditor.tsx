import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import GtkScrolledWindow from "@plaatfm/ui/GtkScrolledWindow";
import GtkBox from "@plaatfm/ui/GtkBox";
import GtkImage from "@plaatfm/ui/GtkImage";
import ColorField from "@plaatfm/preview-extension-remotion/components/ColorField";
import LayerInspector from "@plaatfm/preview-extension-remotion/components/LayerInspector";
import NumberField from "@plaatfm/preview-extension-remotion/components/NumberField";
import RemotionPreview from "@plaatfm/preview-extension-remotion/components/RemotionPreview";
import {
  defaultLayer,
  parseDocument,
  serializeDocument,
  type Layer,
  type LayerKind,
  type VideoDocument,
} from "@plaatfm/preview-extension-remotion/components/document";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import GtkButton from "@plaatfm/ui/GtkButton";

export type RemotionEditorHandle = { save: () => Promise<void>; getContent: () => string };

const RemotionEditor = forwardRef<
  RemotionEditorHandle,
  {
    initialContent: string;
    isReadOnly?: boolean;
    onSave: (content: string) => Promise<void>;
    onDirtyChange?: (dirty: boolean) => void;
  }
>(function RemotionEditor({ initialContent, isReadOnly = false, onSave, onDirtyChange }, ref) {
  const [doc, setDoc] = useState<VideoDocument>(() => parseDocument(initialContent));
  const [selectedId, setSelectedId] = useState(() => doc.layers[0]?.id ?? "");
  const [saving, setSaving] = useState(false);

  const content = useMemo(() => serializeDocument(doc), [doc]);
  const dirty = content !== initialContent;

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  async function save() {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      await onSave(content);
    } finally {
      setSaving(false);
    }
  }

  useImperativeHandle(ref, () => ({ save, getContent: () => content }));

  const selectedLayer = doc.layers.find((l) => l.id === selectedId);

  function patchDoc(patch: Partial<VideoDocument>) {
    setDoc((prev) => ({ ...prev, ...patch }));
  }

  function patchLayer(id: string, patch: Partial<Layer>) {
    setDoc((prev) => ({ ...prev, layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  }

  function addLayer(kind: LayerKind) {
    const layer = defaultLayer(kind);
    setDoc((prev) => ({ ...prev, layers: [...prev.layers, layer] }));
    setSelectedId(layer.id);
  }

  function removeLayer(id: string) {
    setDoc((prev) => ({ ...prev, layers: prev.layers.filter((l) => l.id !== id) }));
    if (id === selectedId) {
      const remaining = doc.layers.filter((l) => l.id !== id);
      setSelectedId(remaining[0]?.id ?? "");
    }
  }

  return (
    <GtkBox className="size-full flex-row">
      <GtkScrolledWindow className="w-80 border-r">
        <GtkBox className="gap-4 p-3">
          <GtkBox className="flex-row items-center justify-between">
            <GtkLabel className="">Video</GtkLabel>
            <GtkLabel className="">{dirty ? "Unsaved changes" : "Saved"}</GtkLabel>
          </GtkBox>

          {!isReadOnly ? (
            <GtkButton
              accessibilityRole="button"
              accessibilityLabel="Save"
              disabled={!dirty || saving}
              onPress={save}
              className={`self-start rounded-full px-3 py-1.5 ${dirty && !saving ? "" : ""}`}
            >
              <GtkLabel className={dirty && !saving ? "" : ""}>
                {saving ? "Saving…" : "Save"}
              </GtkLabel>
            </GtkButton>
          ) : null}

          <GtkBox className="flex-row gap-2">
            <NumberField label="Width" value={doc.width} onChange={(v) => patchDoc({ width: v })} readOnly={isReadOnly} />
            <NumberField label="Height" value={doc.height} onChange={(v) => patchDoc({ height: v })} readOnly={isReadOnly} />
          </GtkBox>
          <GtkBox className="flex-row gap-2">
            <NumberField label="FPS" value={doc.fps} onChange={(v) => patchDoc({ fps: v })} readOnly={isReadOnly} />
            <NumberField label="Frames" value={doc.durationInFrames} onChange={(v) => patchDoc({ durationInFrames: v })} readOnly={isReadOnly} />
          </GtkBox>
          <ColorField label="Background" value={doc.background} onChange={(v) => patchDoc({ background: v })} readOnly={isReadOnly} />

          <GtkBox className="gap-2">
            <GtkLabel className="">Layers</GtkLabel>
            <GtkBox className="gap-1">
              {doc.layers.map((layer) => (
                <GtkButton
                  key={layer.id}
                  onPress={() => setSelectedId(layer.id)}
                  className={`flex-row items-center justify-between rounded-lg px-2 py-1.5 ${layer.id === selectedId ? "" : ""}`}
                >
                  <GtkLabel className="">
                    {layer.name} <GtkLabel className="">{layer.from}–{layer.from + layer.durationInFrames}</GtkLabel>
                  </GtkLabel>
                  {!isReadOnly ? (
                    <GtkButton accessibilityRole="button" accessibilityLabel="Remove layer" onPress={() => removeLayer(layer.id)}>
                      <GtkImage name="x" size={14} className="" />
                    </GtkButton>
                  ) : null}
                </GtkButton>
              ))}
            </GtkBox>
            {!isReadOnly ? (
              <GtkBox className="flex-row gap-2">
                <GtkButton onPress={() => addLayer("text")} className="flex-1 border py-1.5">
                  <GtkLabel className="text-center">+ Text</GtkLabel>
                </GtkButton>
                <GtkButton onPress={() => addLayer("image")} className="flex-1 border py-1.5">
                  <GtkLabel className="text-center">+ Image</GtkLabel>
                </GtkButton>
                <GtkButton onPress={() => addLayer("shape")} className="flex-1 border py-1.5">
                  <GtkLabel className="text-center">+ Shape</GtkLabel>
                </GtkButton>
              </GtkBox>
            ) : null}
          </GtkBox>

          {selectedLayer ? (
            <GtkBox className="gap-2">
              <GtkLabel className="">Properties</GtkLabel>
              <LayerInspector layer={selectedLayer} onChange={(patch) => patchLayer(selectedLayer.id, patch)} readOnly={isReadOnly} />
            </GtkBox>
          ) : null}
        </GtkBox>
      </GtkScrolledWindow>

      <GtkBox className="min-w-0 flex-1">
        <RemotionPreview doc={doc} />
      </GtkBox>
    </GtkBox>
  );
});

export default RemotionEditor;
