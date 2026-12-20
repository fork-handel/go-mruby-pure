"use client"

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"

export type ShellSlot = "sidebar" | "header"

type Slots = Record<ShellSlot, HTMLElement | null>
type Claims = Record<ShellSlot, number>

type Store = {
  nodes: Slots
  claims: Claims
  mount: (slot: ShellSlot, node: HTMLElement | null) => void
  claim: (slot: ShellSlot) => () => void
}

const ShellSlotsContext = createContext<Store | null>(null)

function useStore() {
  const store = useContext(ShellSlotsContext)
  if (!store) throw new Error("shell slots: no <ShellSlots> above this component")
  return store
}

export function ShellSlots({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<Slots>({ sidebar: null, header: null })
  const [claims, setClaims] = useState<Claims>({ sidebar: 0, header: 0 })

  const mount = useCallback((slot: ShellSlot, node: HTMLElement | null) => {
    setNodes((current) => (current[slot] === node ? current : { ...current, [slot]: node }))
  }, [])

  const claim = useCallback((slot: ShellSlot) => {
    setClaims((current) => ({ ...current, [slot]: current[slot] + 1 }))
    return () => setClaims((current) => ({ ...current, [slot]: current[slot] - 1 }))
  }, [])

  const store = useMemo(() => ({ nodes, claims, mount, claim }), [nodes, claims, mount, claim])

  return <ShellSlotsContext.Provider value={store}>{children}</ShellSlotsContext.Provider>
}


export function useShellSlotRef(slot: ShellSlot) {
  const { mount } = useStore()
  return useCallback((node: HTMLElement | null) => mount(slot, node), [mount, slot])
}

export function useShellSlotFilled(slot: ShellSlot) {
  return useStore().claims[slot] > 0
}


function Slot({ slot, children }: { slot: ShellSlot; children: ReactNode }) {
  const { nodes, claim } = useStore()

  useLayoutEffect(() => claim(slot), [claim, slot])

  const node = nodes[slot]

  return node ? createPortal(children, node) : null
}

export function ShellSidebar({ children }: { children: ReactNode }) {
  return <Slot slot="sidebar">{children}</Slot>
}

export function ShellHeader({ children }: { children: ReactNode }) {
  return <Slot slot="header">{children}</Slot>
}
