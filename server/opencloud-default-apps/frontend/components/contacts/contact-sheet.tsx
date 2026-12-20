"use client"

import { Link, router, usePage } from "@inertiajs/react"
import {
  Building2,
  Cake,
  ChevronLeft,
  Globe,
  Mail,
  MapPin,
  NotebookPen,
  Phone,
  Star,
  Tag,
  Trash2,
  UserRound,
} from "lucide-react"
import type { ComponentType, ReactNode } from "react"

import {
  FAVORITE,
  addressLines,
  avatarUri,
  displayName,
  initials,
  types,
  type Address,
  type Card,
  type Detail,
  type Shared,
} from "@/components/contacts/types"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"

// Every group the sheet draws is this: a label, an icon, and rows under it.
function Group({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: ComponentType<{ className?: string }>
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="flex items-center gap-2 px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" />
        {title}
      </h2>

      <div className="divide-y rounded-lg border bg-card">{children}</div>
    </section>
  )
}

function Row({
  label,
  children,
}: {
  label?: string[] | string | null
  children: ReactNode
}) {
  const types = Array.isArray(label) ? label : label ? [label] : []

  return (
    <div className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm">
      <div className="min-w-0 flex-1 break-words">{children}</div>

      {types.length > 0 ? (
        <div className="flex shrink-0 gap-1">
          {types.map((type) => (
            <Badge key={type} variant="secondary">
              {type}
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  )
}

const DATE = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric" })

// A BDAY with no year is stored as one anyway; show what was given rather than
// guessing, and fall back to the raw value if it will not parse.
function birthday(value: string) {
  const parsed = new Date(value)

  return Number.isNaN(parsed.valueOf()) ? value : DATE.format(parsed)
}

export function ContactSheet({ contact }: { contact: Card }) {
  const { base } = usePage<Shared>().props

  const favorite = (value: boolean) =>
    router.patch(`${base}/contacts/${encodeURIComponent(contact.name)}`, { favorite: value }, { preserveScroll: true })

  const remove = () =>
    router.delete(`${base}/contacts/${encodeURIComponent(contact.name)}`)

  const name = contact.structured_name
  const avatar = avatarUri(contact)
  // Favorites is how a favourite is stored, so it is not a category the sheet lists.
  const categories = contact.categories.filter((category) => category.toLowerCase() !== FAVORITE.toLowerCase())

  const hasName =
    name?.additional_names || name?.prefixes || name?.suffixes || contact.nicknames.length > 0

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 border-b px-3 py-2">
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Back" render={<Link href={`${base}/`} />}>
          <ChevronLeft className="size-4" />
        </Button>

        <span className="min-w-0 flex-1 truncate text-sm font-medium">{displayName(contact)}</span>

        <Button
          variant="ghost"
          size="icon"
          aria-label={contact.favorite ? "Unmark as Favorite" : "Mark as Favorite"}
          aria-pressed={contact.favorite}
          onClick={() => favorite(!contact.favorite)}
        >
          <Star className={contact.favorite ? "size-4 fill-current text-amber-500" : "size-4"} />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon" aria-label="Contact Menu">
                <span aria-hidden>⋯</span>
              </Button>
            }
          />

          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => favorite(!contact.favorite)}>
              <Star className="size-4" />
              {contact.favorite ? "Unmark as Favorite" : "Mark as Favorite"}
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem variant="destructive" onClick={remove}>
              <Trash2 className="size-4" />
              Delete Contact
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Avatar className="size-24">
            {avatar ? <AvatarImage src={avatar} alt="" /> : null}
            <AvatarFallback className="text-2xl">{initials(contact) || "?"}</AvatarFallback>
          </Avatar>

          <div>
            <h1 className="text-xl font-semibold">{displayName(contact)}</h1>

            {contact.roles.length > 0 ? (
              <p className="text-sm text-muted-foreground">
                {[contact.roles[0].title, contact.roles[0].organisation_name].filter(Boolean).join(" · ")}
              </p>
            ) : null}
          </div>
        </div>

        <Separator />

        {hasName ? (
          <Group title="Name" icon={UserRound}>
            {name?.prefixes ? <Row label="Prefix">{name.prefixes}</Row> : null}
            {name?.additional_names ? <Row label="Middle">{name.additional_names}</Row> : null}
            {name?.suffixes ? <Row label="Suffix">{name.suffixes}</Row> : null}
            {contact.nicknames.map((nickname) => (
              <Row key={nickname} label="Nickname">
                {nickname}
              </Row>
            ))}
          </Group>
        ) : null}

        {contact.email_addresses.length > 0 ? (
          <Group title="Email" icon={Mail}>
            {contact.email_addresses.map((email: Detail, index: number) => (
              <Row key={`${email.value}-${index}`} label={types(email)}>
                <a className="underline-offset-4 hover:underline" href={`mailto:${email.value}`}>
                  {email.value}
                </a>
              </Row>
            ))}
          </Group>
        ) : null}

        {contact.phone_numbers.length > 0 ? (
          <Group title="Phone" icon={Phone}>
            {contact.phone_numbers.map((phone: Detail, index: number) => (
              <Row key={`${phone.value}-${index}`} label={types(phone)}>
                <a className="underline-offset-4 hover:underline" href={`tel:${phone.value.replace(/\s+/g, "")}`} dir="ltr">
                  {phone.value}
                </a>
              </Row>
            ))}
          </Group>
        ) : null}

        {contact.roles.length > 0 ? (
          <Group title="Organisation" icon={Building2}>
            {contact.roles.map((role, index) => (
              <Row key={`${role.organisation_name}-${index}`} label={role.title || null}>
                {role.organisation_name || role.title}
              </Row>
            ))}
          </Group>
        ) : null}

        {contact.urls.length > 0 ? (
          <Group title="Website" icon={Globe}>
            {contact.urls.map((url) => (
              <Row key={url}>
                <a
                  className="underline-offset-4 hover:underline"
                  href={url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {url}
                </a>
              </Row>
            ))}
          </Group>
        ) : null}

        {contact.birthday ? (
          <Group title="Birthday" icon={Cake}>
            <Row>{birthday(contact.birthday)}</Row>
          </Group>
        ) : null}

        {contact.postal_addresses.length > 0 ? (
          <Group title="Address" icon={MapPin}>
            {contact.postal_addresses.map((address: Address, index: number) => (
              <Row key={`${addressLines(address).join()}-${index}`} label={types(address)}>
                <a
                  className="underline-offset-4 hover:underline"
                  href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(addressLines(address).join(", "))}`}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {addressLines(address).map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </a>
              </Row>
            ))}
          </Group>
        ) : null}

        {contact.note ? (
          <Group title="Notes" icon={NotebookPen}>
            <Row>
              <p className="whitespace-pre-wrap">{contact.note}</p>
            </Row>
          </Group>
        ) : null}

        {categories.length > 0 ? (
          <Group title="Categories" icon={Tag}>
            <Row>
              <div className="flex flex-wrap gap-1">
                {categories.map((category) => (
                  <Badge key={category} variant="outline">
                    {category}
                  </Badge>
                ))}
              </div>
            </Row>
          </Group>
        ) : null}
      </div>
    </div>
  )
}
