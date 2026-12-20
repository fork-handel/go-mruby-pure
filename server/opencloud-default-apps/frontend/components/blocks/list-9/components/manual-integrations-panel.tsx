import { Frame, FramePanel } from "@/components/reui/frame"

import { Button } from "@/components/ui/button"

import { MANUAL_INTEGRATION_ITEMS } from "./data"
import { ManualIntegrationRow } from "./manual-integration-row"

export function ManualIntegrationsPanel() {
  return (
    <Frame stacked className="@container w-full max-w-md">
      <FramePanel className="px-3.5! py-3!">
        {/* Header */}
        <h2 className="text-foreground text-base font-medium">
          Manual Integrations
        </h2>
      </FramePanel>

      <FramePanel className="p-3.5!">
        {/* Content */}
        <ul className="flex flex-col">
          {MANUAL_INTEGRATION_ITEMS.map((item, index) => (
            <ManualIntegrationRow
              key={item.id}
              item={item}
              showSeparator={index < MANUAL_INTEGRATION_ITEMS.length - 1}
            />
          ))}
        </ul>
      </FramePanel>

      <FramePanel className="p-3!">
        {/* Footer */}
        <Button variant="outline" className="text-foreground w-full">
          Browse More
        </Button>
      </FramePanel>
    </Frame>
  )
}