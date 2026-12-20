"use client"

import { router, usePage } from "@inertiajs/react"
import { useEffect } from "react"

import { displayName, sorted, type Shared } from "@/components/contacts/types"

const APPID = "contacts"
const NEW = "contacts.new"
const OPEN = "contacts.open"

/**
 * The data behind the sidebar the host draws for us.
 *
 * The layout itself is config, served from `config+api.rb` and fetched once at
 * boot -- which is why the pane is there before this frame has ever been
 * opened. Only the rows travel over the channel, and only when they change, so
 * a filter result rebinds rows instead of re-sending the UI.
 *
 * Rows are formatted here, where the domain is: the host's template reads
 * `title`, `subtitle` and `favorite` and nothing else.
 */
export function HostSidebar() {
  const { base, cards, url } = usePage<Shared>().props

  useEffect(() => {
    window.plaat?.emit("SET_MODEL", {
      key: "contacts.cards",
      items: sorted(cards).map((card) => ({
        id: card.name,
        title: displayName(card),
        subtitle: card.email_addresses[0]?.value ?? "",
        favorite: card.favorite,
      })),
    })
  }, [cards])

  // Which contact is open, so the host can draw its row as selected. State,
  // not UI: the row template never changes, only what it binds against.
  useEffect(() => {
    const match = /\/contacts\/([^/?#]+)/.exec(url || "")
    window.plaat?.emit("SET_STATE", {
      key: "contacts.selected",
      value: match ? decodeURIComponent(match[1]) : null,
    })
  }, [url])

  // The actions the config's nodes name.
  useEffect(() => {
    const onActivate = (event: Event) => {
      const { id, target } = (event as CustomEvent<{ id?: string; target?: unknown }>).detail ?? {}

      if (id === NEW) return void router.visit(`${base}/contacts/new`)
      if (id === OPEN && typeof target === "string") {
        router.visit(`${base}/contacts/${encodeURIComponent(target)}`)
      }
    }

    window.addEventListener("plaat:activate", onActivate)
    return () => window.removeEventListener("plaat:activate", onActivate)
  }, [base])

  return null
}
