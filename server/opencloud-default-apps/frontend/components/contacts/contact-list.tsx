"use client"

import { Link, router, usePage } from "@inertiajs/react"
import { Plus, Search, Star, X } from "lucide-react"
import { useEffect, useState } from "react"

import { displayName, initials, sorted, type Card, type Shared } from "@/components/contacts/types"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"

// The search entry is a permanent part of the list pane rather than a view of
// its own, and Contacts debounces it by 500ms before filtering.
const DEBOUNCE = 500

function ContactRow({ contact, active, base }: { contact: Card; active: boolean; base: string }) {
  return (
    <Link
      href={`${base}/contacts/${encodeURIComponent(contact.name)}`}
      preserveScroll
      className={[
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
        active ? "bg-accent text-accent-foreground" : "hover:bg-accent/50",
      ].join(" ")}
    >
      <Avatar className="size-8">
        <AvatarFallback>{initials(contact) || "?"}</AvatarFallback>
      </Avatar>

      <span className="min-w-0 flex-1 truncate">{displayName(contact)}</span>

      {contact.favorite ? <Star className="size-3.5 shrink-0 fill-current text-amber-500" /> : null}
    </Link>
  )
}

export function ContactList() {
  const { base, url, query, cards } = usePage<Shared>().props

  // The list pane is two sections, favourites first.
  const ordered = sorted(cards)
  const sections = [
    { title: "Favorites", contacts: ordered.filter((card) => card.favorite) },
    { title: "All Contacts", contacts: ordered.filter((card) => !card.favorite) },
  ].filter((section) => section.contacts.length > 0)
  const [needle, setNeedle] = useState(query)

  // The pane keeps its own text so typing is not waiting on a round trip, and
  // the url catches up once the typing stops.
  useEffect(() => {
    if (needle === query) return

    const timer = setTimeout(() => {
      router.get(
        `${base}/`,
        needle ? { q: needle } : {},
        { preserveState: true, preserveScroll: true, replace: true, only: ["cards", "query"] },
      )
    }, DEBOUNCE)

    return () => clearTimeout(timer)
  }, [needle, query, base])

  const selected = decodeURIComponent(url.match(/^\/contacts\/([^/]+)$/)?.[1] ?? "")

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex items-center gap-2 border-b p-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={needle}
            onChange={(event) => setNeedle(event.target.value)}
            placeholder="Search contacts"
            aria-label="Search contacts"
            className="pl-8"
          />
        </div>

        {needle ? (
          <Button variant="ghost" size="icon" aria-label="Clear search" onClick={() => setNeedle("")}>
            <X className="size-4" />
          </Button>
        ) : null}

        <Button
          variant="ghost"
          size="icon"
          aria-label="Add New Contact"
          title="Add New Contact"
          render={<Link href={`${base}/contacts/new`} />}
        >
          <Plus className="size-4" />
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        {sections.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            {query ? `No contacts match “${query}”.` : "No contacts yet."}
          </p>
        ) : (
          <div className="p-2">
            {sections.map((section) => (
              <div key={section.title} className="mb-2">
                <p className="px-3 py-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {section.title}
                </p>

                <div className="flex flex-col gap-0.5">
                  {section.contacts.map((contact) => (
                    <ContactRow
                      key={contact.name}
                      contact={contact}
                      active={contact.name === selected}
                      base={base}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      <div className="border-t px-3 py-2 text-xs text-muted-foreground">
        {cards.length} {cards.length === 1 ? "contact" : "contacts"}
      </div>
    </div>
  )
}
