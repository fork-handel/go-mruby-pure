"use client"

import { Head, router, usePage } from "@inertiajs/react"
import { Building2, Cake, Globe, Mail, MapPin, NotebookPen, Phone, UserRound } from "lucide-react"
import type { ComponentType, ReactNode } from "react"
import { useState } from "react"

import type { Shared } from "@/components/contacts/types"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"

// TypeCombo's sets, per property.
const CONTACT_TYPES = ["Home", "Work", "Other"] as const
const PHONE_TYPES = ["Cell", "Home", "Work", "Other"] as const

type Detail = { value: string; type: string }
type Address = {
  street: string
  extension: string
  locality: string
  region: string
  postal_code: string
  po_box: string
  country: string
  type: string
}
type Role = { organisation: string; title: string }

const EMPTY_DETAIL: Detail = { value: "", type: "Home" }
const EMPTY_PHONE: Detail = { value: "", type: "Cell" }
const EMPTY_URL: Detail = { value: "", type: "" }
const EMPTY_ADDRESS: Address = {
  street: "",
  extension: "",
  locality: "",
  region: "",
  postal_code: "",
  po_box: "",
  country: "",
  type: "Home",
}
const EMPTY_ROLE: Role = { organisation: "", title: "" }

const filled = (row: object) =>
  Object.entries(row).some(([key, value]) => key !== "type" && String(value).trim() !== "")

// BinChunk keeps one empty child, so the last row is always blank and filling
// it is what produces the next one. Clearing a row empties the value, which is
// how a value is deleted; the server drops blank rows.
function useRows<T extends object>(blank: T) {
  const [rows, setRows] = useState<T[]>([{ ...blank }])

  const update = (index: number, patch: Partial<T>) => {
    setRows((current) => {
      const next = current.map((row, at) => (at === index ? { ...row, ...patch } : row))

      if (index === next.length - 1 && filled(next[index])) next.push({ ...blank })

      return next
    })
  }

  return [rows, update] as const
}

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
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" />
        {title}
      </h2>

      <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">{children}</div>
    </section>
  )
}

function TypeSelect({
  value,
  options,
  onChange,
}: {
  value: string
  options: readonly string[]
  onChange: (value: string) => void
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next ?? "")}>
      <SelectTrigger className="w-28 shrink-0" aria-label="Type">
        <SelectValue />
      </SelectTrigger>

      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function ContactEditor() {
  const { base } = usePage<Shared>().props

  const [fullName, setFullName] = useState("")
  const [nickname, setNickname] = useState("")
  const [birthday, setBirthday] = useState("")
  const [note, setNote] = useState("")
  const [emails, updateEmail] = useRows<Detail>(EMPTY_DETAIL)
  const [phones, updatePhone] = useRows<Detail>(EMPTY_PHONE)
  const [urls, updateUrl] = useRows<Detail>(EMPTY_URL)
  const [addresses, updateAddress] = useRows<Address>(EMPTY_ADDRESS)
  const [roles, updateRole] = useRows<Role>(EMPTY_ROLE)
  const [processing, setProcessing] = useState(false)

  const submit = () => {
    setProcessing(true)

    router.post(
      `${base}/contacts/new`,
      { full_name: fullName, nickname, birthday, note, emails, phones, urls, addresses, roles },
      { onFinish: () => setProcessing(false) },
    )
  }

  return (
    <>
      <Head title="New Contact" />

      <DialogHeader>
        <DialogTitle>New Contact</DialogTitle>
        <DialogDescription>A row fills in as you type the one above it.</DialogDescription>
      </DialogHeader>

      <FieldGroup className="gap-5">
        <Group title="Name" icon={UserRound}>
          <Field>
            <FieldLabel htmlFor="full_name">Full name</FieldLabel>
            <Input
              id="full_name"
              value={fullName}
              autoFocus
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Grace Hopper"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="nickname">Nickname</FieldLabel>
            <Input id="nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} />
          </Field>
        </Group>

        <Group title="Email" icon={Mail}>
          {emails.map((email, index) => (
            <div key={index} className="flex gap-2">
              <Input
                type="email"
                value={email.value}
                aria-label="Email address"
                placeholder="Add email"
                onChange={(event) => updateEmail(index, { value: event.target.value })}
              />
              <TypeSelect
                value={email.type}
                options={CONTACT_TYPES}
                onChange={(type) => updateEmail(index, { type })}
              />
            </div>
          ))}
        </Group>

        <Group title="Phone" icon={Phone}>
          {phones.map((phone, index) => (
            <div key={index} className="flex gap-2">
              <Input
                type="tel"
                value={phone.value}
                aria-label="Phone number"
                placeholder="Add phone number"
                onChange={(event) => updatePhone(index, { value: event.target.value })}
              />
              <TypeSelect
                value={phone.type}
                options={PHONE_TYPES}
                onChange={(type) => updatePhone(index, { type })}
              />
            </div>
          ))}
        </Group>

        <Group title="Organisation" icon={Building2}>
          {roles.map((role, index) => (
            <div key={index} className="flex gap-2">
              <Input
                value={role.organisation}
                aria-label="Organisation"
                placeholder="Organization"
                onChange={(event) => updateRole(index, { organisation: event.target.value })}
              />
              <Input
                value={role.title}
                aria-label="Role"
                placeholder="Role"
                onChange={(event) => updateRole(index, { title: event.target.value })}
              />
            </div>
          ))}
        </Group>

        <Group title="Website" icon={Globe}>
          {urls.map((url, index) => (
            <Input
              key={index}
              type="url"
              value={url.value}
              aria-label="Website"
              placeholder="Website"
              onChange={(event) => updateUrl(index, { value: event.target.value })}
            />
          ))}
        </Group>

        <Group title="Birthday" icon={Cake}>
          <Input
            type="date"
            value={birthday}
            aria-label="Birthday"
            onChange={(event) => setBirthday(event.target.value)}
          />
        </Group>

        <Group title="Address" icon={MapPin}>
          {addresses.map((address, index) => (
            <div key={index} className="flex flex-col gap-2">
              {index > 0 ? <Separator /> : null}

              <div className="flex gap-2">
                <Input
                  value={address.street}
                  aria-label="Street"
                  placeholder="Street"
                  onChange={(event) => updateAddress(index, { street: event.target.value })}
                />
                <TypeSelect
                  value={address.type}
                  options={CONTACT_TYPES}
                  onChange={(type) => updateAddress(index, { type })}
                />
              </div>

              <Input
                value={address.extension}
                aria-label="Extension"
                placeholder="Extension"
                onChange={(event) => updateAddress(index, { extension: event.target.value })}
              />

              <div className="flex gap-2">
                <Input
                  value={address.locality}
                  aria-label="City"
                  placeholder="City"
                  onChange={(event) => updateAddress(index, { locality: event.target.value })}
                />
                <Input
                  value={address.region}
                  aria-label="State/Province"
                  placeholder="State/Province"
                  onChange={(event) => updateAddress(index, { region: event.target.value })}
                />
              </div>

              <div className="flex gap-2">
                <Input
                  value={address.postal_code}
                  aria-label="Zip/Postal Code"
                  placeholder="Zip/Postal Code"
                  onChange={(event) => updateAddress(index, { postal_code: event.target.value })}
                />
                <Input
                  value={address.po_box}
                  aria-label="PO box"
                  placeholder="PO box"
                  onChange={(event) => updateAddress(index, { po_box: event.target.value })}
                />
              </div>

              <Input
                value={address.country}
                aria-label="Country"
                placeholder="Country"
                onChange={(event) => updateAddress(index, { country: event.target.value })}
              />
            </div>
          ))}
        </Group>

        <Group title="Notes" icon={NotebookPen}>
          <Textarea value={note} aria-label="Notes" rows={4} onChange={(event) => setNote(event.target.value)} />
        </Group>
      </FieldGroup>

      <DialogFooter className="gap-2">
        <Button onClick={submit} disabled={processing || fullName.trim() === ""}>
          Add
        </Button>
        <DialogClose render={<Button variant="ghost" type="button" />}>Cancel</DialogClose>
      </DialogFooter>
    </>
  )
}
