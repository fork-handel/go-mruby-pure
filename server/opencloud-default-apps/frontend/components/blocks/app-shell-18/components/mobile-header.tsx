import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useAiAssistant } from "./ai-assistant"
import { ORG } from "./data"
import { Logo } from "./logo"
import { SparklesIcon } from "lucide-react"

// Slim top bar shown only on mobile. The sidebar trigger opens the primitive's
// drawer (which carries the full sidebar, including the account menu); the
// Sparkles button opens the AI assistant Sheet.
export function MobileHeader() {
  const { toggle } = useAiAssistant()

  return (
    <header className="flex shrink-0 items-center gap-2 border-b px-3 py-2.5 md:hidden">
      <SidebarTrigger />
      <a href="#" aria-label={ORG.name} className="flex items-center gap-2">
        <Logo />
        <span className="text-sm font-medium">{ORG.name}</span>
      </a>
      <Button
        variant="ghost"
        size="icon-sm"
        className="ml-auto"
        onClick={toggle}
        aria-label="Open AI assistant"
      >
        <SparklesIcon aria-hidden="true" />
      </Button>
    </header>
  )
}