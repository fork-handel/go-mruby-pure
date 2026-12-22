import {type PointIdOf} from "@plaatfm/extension-system/extension-points";
import {useExtensionPoint} from "@/extensions/points";

import { debug } from "@plaatfm/ui/debug";

const log = debug("plaat:extensions");

/** Renders every extension at a slot. */
export default function CustomComponentTarget({
  extensionPoint,
}: {
  extensionPoint: PointIdOf<"customComponent">;
}) {
  const { customComponent } = useExtensionPoint(extensionPoint);
  log("CustomComponentTarget", extensionPoint, customComponent.length);
  return customComponent.map(({ id, render: Render }) => <Render key={id} />);
}
