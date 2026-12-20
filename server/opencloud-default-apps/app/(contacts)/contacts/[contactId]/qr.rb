# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/qr — Share as QR Code [modal]
#
# Contacts: data/ui/contacts-qr-code-dialog.blp, src/contacts-qr-code-dialog.vala
#
# The contact's vCard as a QR code, for a phone to scan.
# ── gnome-contacts' widget tree ────────────────────────────────────────────
#
# COMPONENT NAMES ONLY, extracted from the sources named below -- properties,
# bindings, styles and handlers are dropped. This is the STRUCTURE to rebuild,
# not a prescription: an Adw.ActionRow is a GTK list row, and what it becomes
# in shadcn/reui is the next decision, not one this records.
#
# Adw.* is libadwaita, which is where the patterns live (PreferencesPage ->
# PreferencesGroup -> ActionRow is GNOME's settings idiom). Gtk.* is plain
# GTK. A bare <Name> with no prefix is one of gnome-contacts' own widgets, and
# gets its own tree below if this view is where it is built.
#
# data/ui/contacts-qr-code-dialog.blp
#
#   <Adw.Dialog id="ContactsQrCodeDialog">
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top" />
#       <Gtk.ScrolledWindow slot="content">
#         <Adw.Clamp>
#           <Gtk.Box>
#             <Gtk.Picture id="qr_image" />
#             <Gtk.Label id="qr_title" />
#             <Gtk.Label id="qr_subtitle" />
#           </Gtk.Box>
#           <Gtk.ShortcutController>
#             <Gtk.Shortcut />
#           </Gtk.ShortcutController>
#         </Adw.Clamp>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# The dialog's title is "Share Contact", qr_title is the fixed "Scan to Save", and
# qr_subtitle is "Scan the QR code to save the contact <b>%s</b>." with the display name.
# The Shortcut is Escape -> window.close, which the ModalHost already does.
#
# src/contacts-qr-code-dialog.vala has no widgets of its own: it runs
# Io.VCardExportOperation over the one individual into a memory stream, then libqrencode
# over that vCard string, and sets the resulting texture on qr_image. Here that split is the
# dialog (this file) plus the bitmap route (contacts/[contactId]/qr+api.rb), so qr_image is
# an <img> pointed at it.
