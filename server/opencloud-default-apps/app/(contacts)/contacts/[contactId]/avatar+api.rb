# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/avatar — Avatar [api]
#
# Contacts: src/contacts-avatar.vala, src/core/contacts-avatar-chunk.vala
#
# The avatar bytes, or the generated initials-and-colour fallback when the contact has none.
# ── what the bytes are ─────────────────────────────────────────────────────
#
# No view, so no widget tree. Upstream there is no endpoint either: this route
# exists because the browser needs a URL where GTK had a GdkPaintable.
#
# The stored avatar. AvatarChunk wraps a Folks LoadableIcon, bound to the
# persona's AvatarDetails.avatar; save_to_persona calls change_avatar on it. A
# newly chosen avatar is always a BytesIcon over PNG — AvatarSelector does
# texture.save_to_png_bytes() on the selection — so PNG is the format to
# answer with, whatever the backend stored. A linked contact has one avatar
# chunk per persona and the widget asks for get_most_relevant_chunk("avatar"),
# so this route answers with the most relevant one, not a merge.
#
# The fallback. When the chunk is empty there are no bytes at all upstream:
# Contacts.Avatar is an Adw.Bin around an Adw.Avatar, and libadwaita draws the
# fallback — the contact's initials over a colour derived by hashing the name
# into its palette. The name is Contact.fetch_name(), and when that is empty
# Contacts falls back to fetch_display_name() for the COLOUR ONLY, with
# show_initials off, so a contact with no real name gets a coloured blank, not
# letters from an email address. Either we render that here (initials + hashed
# colour, as SVG or PNG) or we 404 and let the component draw it; the second
# matches upstream, where the fallback is a widget and never an image.
#
# Sizes and scales. Contacts.Avatar.load_avatar loads the icon at avatar_size
# (LoadableIcon.load_async (size)), then re-requests the decoded frame through
# a Gly.FrameRequest scaled to size x size, i.e. a square at exactly the pixel
# size asked for. The sizes asked for across the app:
#
#   128  PROFILE_SIZE — ContactSheet, and the EditableAvatar in ContactEditor
#   128  MAIN_SIZE    — what AvatarSelector loads a chunk's avatar at
#    64  ICONS_SIZE   — the selector's thumbnail cells
#    54  AVATAR_SIZE  — LinkSuggestionGrid
#    48  LIST_AVATAR_SIZE, and Contacts.Avatar's own default
#
# Nothing applies a HiDPI scale factor by hand — GTK does that under the
# paintable. Here that is a `?size=` on this route plus the browser's DPR, so
# the sizes above are the set worth supporting, not a continuous range.
#
# Where the bytes come from is still open (see docs/parity/contacts.md —
# Backend): the vCard PHOTO property over CardDAV, or a blob beside the
# contact row. Either way this route is a read: content type from the stored
# bytes, an ETag off the chunk so the list's 48px requests cache, and the
# fallback decision above when the chunk is empty.
