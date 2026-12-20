import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { cn } from "cn"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import {
  AI_REPLIES,
  AI_SUGGESTIONS,
  AI_THREAD,
  USER,
  type AiMessage,
} from "./data"
import { SparklesIcon, XIcon, SendIcon } from "lucide-react"

// ── Breakpoint ──
// Below lg the assistant rides an overlay Sheet; at lg+ it is an in-flow panel.
// The sidebar (250px) plus an in-flow assistant (320px) leaves too little for
// the center column on tablets, so the third surface only joins the row when
// there is room for all three.
const LG_BREAKPOINT = 1024

function useIsBelowLg() {
  const [below, setBelow] = useState<boolean | undefined>(undefined)

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${LG_BREAKPOINT - 1}px)`)
    const onChange = () => setBelow(window.innerWidth < LG_BREAKPOINT)
    mql.addEventListener("change", onChange)
    onChange()
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!below
}

// ── Context ──
// At lg+ the assistant is an in-flow panel that pushes the body via a width
// animation; below lg it is a Sheet drawer. Each surface keeps its own open
// state, and one breakpoint-aware trigger drives whichever is active.

type AiAssistantContextType = {
  // Open state of whichever surface the current width uses.
  open: boolean
  toggle: () => void
  close: () => void
  // Surface routing for the render.
  belowLg: boolean
  inFlowOpen: boolean
  sheetOpen: boolean
}

const AiAssistantContext = createContext<AiAssistantContextType>({
  open: true,
  toggle: () => {},
  close: () => {},
  belowLg: false,
  inFlowOpen: true,
  sheetOpen: false,
})

export function AiAssistantProvider({ children }: { children: ReactNode }) {
  const belowLg = useIsBelowLg()
  const [inFlowOpen, setInFlowOpen] = useState(true)
  const [sheetOpen, setSheetOpen] = useState(false)

  const open = belowLg ? sheetOpen : inFlowOpen
  const toggle = () =>
    belowLg ? setSheetOpen((o) => !o) : setInFlowOpen((o) => !o)
  const close = () => (belowLg ? setSheetOpen(false) : setInFlowOpen(false))

  return (
    <AiAssistantContext.Provider
      value={{ open, toggle, close, belowLg, inFlowOpen, sheetOpen }}
    >
      {children}
    </AiAssistantContext.Provider>
  )
}

export function useAiAssistant() {
  return useContext(AiAssistantContext)
}

// ── Sparkles mark ──

function SparklesMark({ className }: { className?: string }) {
  return (
    <SparklesIcon className={className} aria-hidden="true" />
  )
}

// ── Message bubble ──

function MessageBubble({ message }: { message: AiMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex items-start justify-end gap-2.5">
        <p className="bg-primary text-primary-foreground max-w-[80%] rounded-lg rounded-tr-sm px-3 py-2 text-sm leading-snug">
          {message.text}
        </p>
        <Avatar className="size-6 shrink-0">
          <AvatarImage src={USER.avatar} alt={USER.name} />
          <AvatarFallback className="text-[10px]">
            {USER.initials}
          </AvatarFallback>
        </Avatar>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-2.5">
      <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-md">
        <SparklesMark className="size-3.5" />
      </span>
      <p className="bg-muted text-foreground max-w-[80%] rounded-lg rounded-tl-sm px-3 py-2 text-sm leading-snug">
        {message.text}
      </p>
    </div>
  )
}

// ── Typing indicator ──

function TypingBubble() {
  return (
    <div className="flex items-start gap-2.5">
      <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-md">
        <SparklesMark className="size-3.5" />
      </span>
      <div className="bg-muted flex items-center gap-0.5 rounded-lg rounded-tl-sm px-3 py-2">
        <span className="bg-muted-foreground/50 size-1 animate-bounce rounded-full [animation-delay:-0.3s]" />
        <span className="bg-muted-foreground/50 size-1 animate-bounce rounded-full [animation-delay:-0.15s]" />
        <span className="bg-muted-foreground/50 size-1 animate-bounce rounded-full" />
      </div>
    </div>
  )
}

// ── Panel ──

function AiAssistantPanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<AiMessage[]>(AI_THREAD)
  const [input, setInput] = useState("")
  const [pending, setPending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const idRef = useRef(AI_THREAD.length)
  const timerRef = useRef<number | null>(null)

  // Keep the newest message in view as the thread grows.
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, pending])

  // Clear a pending reply timer if the panel unmounts (mobile Sheet close).
  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const send = (raw: string) => {
    const text = raw.trim()
    if (!text || pending) return

    idRef.current += 1
    setMessages((prev) => [
      ...prev,
      { id: `m${idRef.current}`, role: "user", text },
    ])
    setInput("")
    setPending(true)

    const reply = AI_REPLIES[idRef.current % AI_REPLIES.length]
    timerRef.current = window.setTimeout(() => {
      idRef.current += 1
      setMessages((prev) => [
        ...prev,
        { id: `m${idRef.current}`, role: "assistant", text: reply },
      ])
      setPending(false)
    }, 900)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      send(input)
    }
  }

  // Quick prompts only until the visitor starts their own conversation.
  const showSuggestions = messages.length <= AI_THREAD.length && !pending

  return (
    <div className="flex h-full w-full flex-col">
      {/* Header */}
      <div className="flex h-(--header-height) shrink-0 items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-2">
          <span className="bg-primary/10 text-primary flex size-6 items-center justify-center rounded-md">
            <SparklesMark className="size-3.5" />
          </span>
          <h2 className="text-sm font-medium">AI Assistant</h2>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Close AI assistant"
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>

      <Separator />

      {/* Thread */}
      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4"
      >
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {pending && <TypingBubble />}

        {showSuggestions && (
          <div className="space-y-2 pt-1">
            <p className="text-muted-foreground text-xs">Suggested</p>
            <div className="flex flex-wrap gap-2">
              {AI_SUGGESTIONS.map((suggestion) => (
                <Button
                  key={suggestion}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full font-normal"
                  onClick={() => send(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        className="shrink-0 p-3"
        onSubmit={(event) => {
          event.preventDefault()
          send(input)
        }}
      >
        <div className="relative">
          <Textarea
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask anything about your tasks..."
            aria-label="Message the AI assistant"
            className="min-h-16 resize-none pr-11"
          />
          <Button
            type="submit"
            size="icon-sm"
            disabled={!input.trim() || pending}
            className="absolute right-2 bottom-2"
            aria-label="Send message"
          >
            <SendIcon aria-hidden="true" />
          </Button>
        </div>
      </form>
    </div>
  )
}

// ── Assistant surface (lg+ in-flow + below-lg Sheet) ──

export function AiAssistant() {
  const { belowLg, inFlowOpen, sheetOpen, close } = useAiAssistant()

  if (belowLg) {
    return (
      <Sheet open={sheetOpen} onOpenChange={(open) => !open && close()}>
        <SheetContent
          side="right"
          className="w-[300px] p-0 [&>button]:hidden"
          style={
            {
              "--sidebar-width": "300px",
              "--header-height": "56px",
            } as CSSProperties
          }
        >
          <SheetTitle className="sr-only">AI Assistant</SheetTitle>
          <SheetDescription className="sr-only">
            Conversational assistant for your tasks.
          </SheetDescription>
          <AiAssistantPanel onClose={close} />
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <div
      role="complementary"
      aria-label="AI assistant"
      aria-hidden={!inFlowOpen}
      inert={!inFlowOpen}
      className={cn(
        "h-svh shrink-0 overflow-hidden transition-[width] duration-300 ease-in-out",
        inFlowOpen ? "w-[320px]" : "w-0"
      )}
    >
      <div className="bg-background my-2 me-2 flex h-[calc(100%-1rem)] w-[312px] flex-col overflow-hidden rounded-lg border shadow-xs">
        <AiAssistantPanel onClose={close} />
      </div>
    </div>
  )
}