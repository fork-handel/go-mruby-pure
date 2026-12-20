// CardDAV::Card#to_h, in the vCard parser's own spelling. Nothing here is
// renamed or derived on the Ruby side, so initials, the avatar data uri, the
// address lines and the capitalised types are this app's own business.

export type Detail = { value: string; type: string[] }

export type Address = {
  po_box: string | null
  extension: string | null
  street: string | null
  locality: string | null
  region: string | null
  postal_code: string | null
  country: string | null
  type: string[]
}

export type StructuredName = {
  family_name: string | null
  given_name: string | null
  additional_names: string | null
  prefixes: string | null
  suffixes: string | null
}

export type Card = {
  name: string
  uid: string | null
  full_name: string | null
  structured_name: StructuredName | null
  nicknames: string[]
  email_addresses: Detail[]
  phone_numbers: Detail[]
  urls: string[]
  roles: { organisation_name: string; title: string }[]
  postal_addresses: Address[]
  birthday: string | null
  note: string | null
  categories: string[]
  favorite: boolean
  // Left off the list, where a photo per row would be megabytes of base64.
  avatar?: { media_type: string | null; data: string } | null
}

export type Shared = {
  base: string
  url: string
  query: string
  cards: Card[]
}

// libadwaita's Adw.Avatar fallback: the given and family initials, else the
// first two words of the formatted name.
export function initials(card: Card) {
  const name = card.structured_name
  let parts = [name?.given_name, name?.family_name].map((part) => part ?? "").filter(Boolean)

  if (parts.length === 0) parts = (card.full_name ?? "").split(/\s+/).filter(Boolean)

  return parts
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("")
}

export function displayName(card: Card) {
  return card.full_name || "Unnamed"
}

export function avatarUri(card: Card) {
  const avatar = card.avatar

  return avatar ? `data:${avatar.media_type ?? "application/octet-stream"};base64,${avatar.data}` : null
}

export function types(detail: { type: string[] }) {
  return detail.type.map((type) => type.charAt(0).toUpperCase() + type.slice(1).toLowerCase())
}

// The seven ADR components, in the order Contacts' AddressEditor shows them.
export function addressLines(address: Address) {
  return [
    address.street,
    address.extension,
    address.locality,
    address.region,
    address.postal_code,
    address.po_box,
    address.country,
  ]
    .map((part) => part ?? "")
    .filter(Boolean)
}

// Favourites first, then the surname: IndividualSorter's rule, where
// favourites-first is unconditional rather than one of the sort options.
export function sorted(cards: Card[]) {
  return [...cards].sort((left, right) => {
    if (left.favorite !== right.favorite) return left.favorite ? -1 : 1

    const family = (left.structured_name?.family_name ?? "").localeCompare(
      right.structured_name?.family_name ?? "",
      undefined,
      { sensitivity: "base" },
    )

    return family !== 0 ? family : displayName(left).localeCompare(displayName(right))
  })
}

export const FAVORITE = "Favorites"
