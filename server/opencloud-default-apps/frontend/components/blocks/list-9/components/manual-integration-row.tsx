import { Button } from "@/components/ui/button"
import { Item, ItemMedia } from "@/components/ui/item"
import { Separator } from "@/components/ui/separator"
import { type ManualIntegrationItem } from "./data"
import { PlusIcon } from "lucide-react"

export function ManualIntegrationRow({
  item,
  showSeparator,
}: {
  item: ManualIntegrationItem
  showSeparator: boolean
}) {
  return (
    <li>
      <div className="flex items-center gap-2">
        <Item className="border-background bg-muted [&_svg]:text-accent-foreground flex size-10 shrink-0 items-center justify-center border-3 p-0 shadow-[0_1px_3px_0_rgba(0,0,0,0.14)] dark:border [&_svg]:size-5 [&_svg]:opacity-70">
          <ItemMedia variant="icon" className="size-auto">
            {item.icon}
          </ItemMedia>
        </Item>

        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-foreground text-sm font-medium">{item.name}</p>
          <p className="text-muted-foreground text-xs">{item.description}</p>
        </div>

        <Button
          variant="outline"
          size="icon"
          aria-label={`Add ${item.name} integration`}
          className="text-foreground"
        >
          <PlusIcon className="opacity-60" aria-hidden="true" />
        </Button>
      </div>
      {showSeparator ? (
        <Separator className="my-2.5 w-auto border-t border-dashed bg-transparent" />
      ) : null}
    </li>
  )
}