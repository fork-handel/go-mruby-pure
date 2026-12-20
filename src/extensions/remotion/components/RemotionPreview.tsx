import GtkPicture from "@/components/adw/GtkPicture";
import type { Layer, VideoDocument } from "@/extensions/remotion/components/document";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";

function ShapeLayer({ layer }: { layer: Layer }) {
  if (layer.shape === "circle") {
    return <GtkBox style={{ width: layer.width, height: layer.width, borderRadius: 9999, backgroundColor: layer.fill }} />;
  }
  if (layer.shape === "triangle") {
    return (
      <GtkBox
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: layer.width / 2,
          borderRightWidth: layer.width / 2,
          borderBottomWidth: layer.height,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderBottomColor: layer.fill,
        }}
      />
    );
  }
  return <GtkBox style={{ width: layer.width, height: layer.height, borderRadius: layer.radius, backgroundColor: layer.fill }} />;
}

function LayerBody({ layer }: { layer: Layer }) {
  if (layer.kind === "text") {
    return (
      <GtkLabel style={{ color: layer.color, fontSize: layer.fontSize / 4, fontWeight: String(layer.fontWeight) as never, textAlign: "center" }}>
        {layer.text}
      </GtkLabel>
    );
  }
  if (layer.kind === "image") {
    if (!layer.src) return null;
    return <GtkPicture source={{ uri: layer.src }} style={{ width: layer.width, height: layer.height, resizeMode: "contain" }} />;
  }
  return <ShapeLayer layer={layer} />;
}

export default function RemotionPreview({ doc }: { doc: VideoDocument }) {
  const aspectRatio = doc.width / doc.height;

  return (
    <GtkBox className="w-full items-center justify-center p-4">
      <GtkBox
        className="w-full max-w-2xl overflow-hidden"
        style={{ aspectRatio, backgroundColor: doc.background }}
      >
        {doc.layers.map((layer) => (
          <GtkBox
            key={layer.id}
            className="absolute inset-0 items-center justify-center"
            style={{ transform: [{ translateX: layer.x / 4 }, { translateY: layer.y / 4 }] }}
          >
            <LayerBody layer={layer} />
          </GtkBox>
        ))}
      </GtkBox>
    </GtkBox>
  );
}
