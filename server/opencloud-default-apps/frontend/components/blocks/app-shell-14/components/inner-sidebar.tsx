import { createContext, useContext, useState, type ReactNode } from "react"
import { cn } from "cn"

// ── Context ──

type InnerSidebarContextType = {
  isOpen: boolean
  toggle: () => void
  mobileOpen: boolean
  toggleMobile: () => void
  setMobileOpen: (open: boolean) => void
}

const InnerSidebarContext = createContext<InnerSidebarContextType>({
  isOpen: true,
  toggle: () => {},
  mobileOpen: false,
  toggleMobile: () => {},
  setMobileOpen: () => {},
})

// ── Provider ──

export function InnerSidebarProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <InnerSidebarContext.Provider
      value={{
        isOpen,
        toggle: () => setIsOpen((o) => !o),
        mobileOpen,
        toggleMobile: () => setMobileOpen((o) => !o),
        setMobileOpen,
      }}
    >
      {children}
    </InnerSidebarContext.Provider>
  )
}

// ── Hook ──

export function useInnerSidebar() {
  return useContext(InnerSidebarContext)
}

// ── Inner Sidebar ──
// Desktop-only: on mobile the inner content is surfaced inside the app sidebar.

interface InnerSidebarProps {
  /** Accessible label for the sidebar region */
  label: string
  /** Composable content rendered inside the desktop aside */
  children: ReactNode
}

export function InnerSidebar({ label, children }: InnerSidebarProps) {
  const { isOpen } = useInnerSidebar()

  return (
    <aside
      className={cn(
        "border-border hidden shrink-0 overflow-hidden border-r md:flex",
        "transition-[width] duration-200 ease-linear motion-reduce:transition-none",
        isOpen ? "w-(--sidebar-width-inner)" : "w-0 border-r-0"
      )}
      aria-label={`${label} navigation`}
    >
      <div className="flex w-(--sidebar-width-inner) shrink-0 flex-col overflow-hidden">
        {children}
      </div>
    </aside>
  )
}