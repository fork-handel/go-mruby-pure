# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/edit — Editing %s
#
# Contacts: src/contacts-contact-editor.vala, src/contacts-type-combo.vala, src/core/contacts-bin-chunk.vala
#
# The editor on an existing contact: one group per persona, a row per property, a type combo per
# address and phone, and Show More for the rest. PATCH is win.edit-contact-save.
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
# data/ui/contacts-contact-pane.blp (the pane stack's contact-editor-page)
#
#   <Adw.Bin id="ContactsContactPane">
#     <Gtk.Stack id="stack">
#       <Gtk.StackPage id="contact_editor_page">
#         <Gtk.ScrolledWindow slot="child" id="contact_editor_view">
#           <Adw.Clamp id="contact_editor_clamp">
#             <Gtk.Box id="contact_editor_box">
#               <ContactEditor />
#             </Gtk.Box>
#           </Adw.Clamp>
#         </Gtk.ScrolledWindow>
#       </Gtk.StackPage>
#     </Gtk.Stack>
#   </Adw.Bin>
#
# The editor is a third page of the same stack that holds none-selected-page and
# contact-sheet-page, clamped to the same maximum width as the sheet.
#
# data/ui/contacts-main-window.blp (right_header, while state.editing ())
#
#   <Adw.HeaderBar id="right_header">
#     <Gtk.Button id="cancel_button" />
#     <Gtk.Button slot="end" id="done_button" />
#   </Adw.HeaderBar>
#
# cancel_button is win.cancel, done_button is win.edit-contact-save and is
# labelled "_Done" in UiState.UPDATING. Both are hidden in every other state, and
# everything else in the header goes the other way: contact_sheet_buttons
# (edit_contact_button + the contact hamburger), add_button and
# primary_menu_button are hidden, show_end_title_buttons is off, show_title is on
# and the page title is "Editing %s". filter_entry and the contact list go
# insensitive for the duration. Leaving the editor either way (save or cancel)
# resets the title and returns to UiState.SHOWING.
#
# src/contacts-contact-editor.vala -- ContactEditor (built in Vala, no Blueprint)
#
#   <ContactEditor>
#     <Gtk.Label />
#     <PersonaEditor />
#   </ContactEditor>
#
# A vertical box over the Contact's chunks. One PersonaEditor per distinct
# persona, in model order; the Gtk.Label is the persona store name
# (Utils.format_persona_store_name_for_contact) and is added only for the second
# and later personas, so a single-book contact shows no store heading. A linked
# contact is several personas, hence several complete PersonaEditors stacked --
# everything below this line is per-persona.
#
# src/contacts-contact-editor.vala -- PersonaEditor
#
#   <PersonaEditor>
#     <EditableAvatar />
#     <ContactEditorProperty />
#     <ContactEditorGroup />
#     <Adw.PreferencesGroup>
#       <Adw.ButtonRow />
#     </Adw.PreferencesGroup>
#   </PersonaEditor>
#
# Also a vertical box, with one child per chunk of this persona, ordered by
# ChunkSorter's SORTED_PROPERTIES: avatar, full-name, email-addresses,
# phone-numbers, im-addresses, roles, urls, nickname, birthday,
# postal-addresses, notes. Single-valued chunks (avatar, full-name, nickname,
# birthday) become one child directly; multi-valued ones (emails, phones, urls,
# roles, addresses, notes) become a ContactEditorGroup wrapping one
# ContactEditorProperty per value.
#
# Which chunks appear is two filters OR'd: IMPORTANT_PROPERTIES (avatar,
# full-name, email-addresses, phone-numbers) are always shown, and anything in
# SUPPORTED_PROPERTIES (those four plus birthday, nickname, notes,
# postal-addresses, roles, urls) is shown when non-empty. The trailing
# Adw.PreferencesGroup + Adw.ButtonRow is "_Show More": activating it unparents
# itself and widens the always-shown filter to all of SUPPORTED_PROPERTIES, so
# the empty birthday / nickname / notes / address / role / url rows appear. That
# is editor-local state, not a route.
#
# ensure_chunks() creates an empty chunk for every writeable property before any
# of this, which is why "Show More" has rows to reveal at all.
#
# NOT BUILT, though the chunks exist and the sheet renders them: alias,
# structured-name and im-addresses. They are absent from SUPPORTED_PROPERTIES
# and create_widget_for_chunk has no case for them, so it returns null and logs
# "Unsupported property". im-addresses is in ChunkSorter's order but is
# view-only; structured name and alias cannot be edited in this app at all.
#
# src/contacts-contact-editor.vala -- ContactEditorProperty
#
#   <ContactEditorProperty>
#     <Gtk.Revealer>
#       <Gtk.Revealer>
#         <Adw.PreferencesGroup>
#           ...
#         </Adw.PreferencesGroup>
#       </Gtk.Revealer>
#     </Gtk.Revealer>
#   </ContactEditorProperty>
#
# The wrapper every property row sits in: two nested revealers (slide-down over
# crossfade) around one Adw.PreferencesGroup. add() appends further rows to the
# same group, which is how the role property gets two rows and how
# add_type_combo() hangs a TypeComboRow under an email, phone or address.
#
# src/contacts-contact-editor.vala -- ContactEditorGroup
#
#   <ContactEditorGroup>
#     <ContactEditorProperty />
#   </ContactEditorGroup>
#
# A vertical box bound to a BinChunk's items_changed: one ContactEditorProperty
# per BinChunkChild, inserted and removed as the model changes, revealed after
# insertion so the animation is visible. There is no "+" button and no per-row
# delete button anywhere in the editor: BinChunk guarantees exactly one empty
# child, so typing into the last empty email row makes the next empty one appear,
# and clearing a row's text is how a value is removed.
#
# src/contacts-contact-editor.vala -- create_widget_for_full_name
#
#   <ContactEditorProperty>
#     <Adw.EntryRow />
#   </ContactEditorProperty>
#
# src/contacts-contact-editor.vala -- create_widget_for_nickname
#
#   <ContactEditorProperty>
#     <Adw.EntryRow>
#       <Gtk.Image slot="prefix" />
#     </Adw.EntryRow>
#   </ContactEditorProperty>
#
# src/contacts-contact-editor.vala -- create_email_widget
#
#   <ContactEditorProperty>
#     <Adw.EntryRow>
#       <Gtk.Image slot="prefix" />
#     </Adw.EntryRow>
#     <TypeComboRow />
#   </ContactEditorProperty>
#
# src/contacts-contact-editor.vala -- create_phone_widget
#
#   <ContactEditorProperty>
#     <Adw.EntryRow>
#       <Gtk.Image slot="prefix" />
#     </Adw.EntryRow>
#     <TypeComboRow />
#   </ContactEditorProperty>
#
# Same shape as the email row; the two differ only in input purpose, title and
# the TypeSet behind the combo (TypeSet.email vs TypeSet.phone).
#
# src/contacts-contact-editor.vala -- create_url_widget
#
#   <ContactEditorProperty>
#     <Adw.EntryRow>
#       <Gtk.Image slot="prefix" />
#     </Adw.EntryRow>
#   </ContactEditorProperty>
#
# No type combo on urls, unlike emails, phones and addresses.
#
# src/contacts-contact-editor.vala -- create_widget_for_birthday
#
#   <ContactEditorProperty>
#     <Adw.ActionRow>
#       <Gtk.Image slot="prefix" />
#       <Gtk.Image slot="suffix" />
#     </Adw.ActionRow>
#   </ContactEditorProperty>
#
# Activatable, with the go-next suffix: it opens BirthdayEditor, which is
# contacts/:contactId/edit/birthday here. Subtitle is the formatted local date
# and is blank when there is no birthday.
#
# src/contacts-contact-editor.vala -- create_note_widget
#
#   <ContactEditorProperty>
#     <Adw.PreferencesRow>
#       <Gtk.Box slot="child">
#         <Gtk.Box>
#           <Gtk.Image />
#         </Gtk.Box>
#         <Gtk.ScrolledWindow>
#           <Gtk.TextView slot="child" />
#         </Gtk.ScrolledWindow>
#       </Gtk.Box>
#     </Adw.PreferencesRow>
#   </ContactEditorProperty>
#
# Built inline, hand-rolling the prefix box an Adw.EntryRow would have given it,
# because a row needs a multi-line text view. Upstream marks it "//XXX create a
# subclass NoteEditor instead"; this is what it builds today.
#
# src/contacts-contact-editor.vala -- create_address_widget
#
#   <ContactEditorProperty>
#     <Adw.PreferencesRow>
#       <Gtk.Box slot="child">
#         <Gtk.Box>
#           <Gtk.Image />
#         </Gtk.Box>
#         <AddressEditor />
#       </Gtk.Box>
#     </Adw.PreferencesRow>
#     <TypeComboRow />
#   </ContactEditorProperty>
#
# The same hand-rolled row as the note, with an AddressEditor where the text view
# was, plus a TypeComboRow on TypeSet.general. Also marked "//XXX create a
# subclass AddressEditor instead" upstream -- AddressEditor exists, but only as
# the field stack inside this row, not as the row itself.
#
# src/contacts-contact-editor.vala -- AddressEditor
#
#   <AddressEditor>
#     <Gtk.Entry />
#     <Gtk.Entry />
#     <Gtk.Entry />
#     <Gtk.Entry />
#     <Gtk.Entry />
#     <Gtk.Entry />
#     <Gtk.Entry />
#   </AddressEditor>
#
# Seven flat entries in a vertical box, one per postal element, in this order:
# street, extension, locality ("City"), region ("State/Province"), postal_code
# ("Zip/Postal Code"), po_box, country. Placeholders, not titles -- there are no
# labels. One address value is all seven.
#
# src/contacts-contact-editor.vala -- create_role_widget
#
#   <ContactEditorProperty>
#     <Adw.EntryRow>
#       <Gtk.Image slot="prefix" />
#     </Adw.EntryRow>
#     <Adw.EntryRow />
#   </ContactEditorProperty>
#
# Two rows in one property: "Organization" (with the prefix icon) then "Role".
#
# src/contacts-type-combo.vala
#
#   <Adw.ComboRow id="TypeComboRow" />
#
# An Adw.ComboRow whose model is a TypeSet (email / phone / general) listing
# Home, Work, Other and every custom vCard label seen so far, selected from the
# child's vCard parameters and writing back through adapt_parameters.
#
# src/contacts-editable-avatar.vala + data/ui/contacts-editable-avatar.blp
#
#   <Gtk.Widget id="ContactsEditableAvatar">
#     <Gtk.Overlay id="overlay">
#       <Avatar />
#       <Adw.Bin slot="overlay">
#         <Gtk.Button />
#       </Adw.Bin>
#       <Adw.Bin slot="overlay">
#         <Gtk.Button />
#       </Adw.Bin>
#     </Gtk.Overlay>
#   </Gtk.Widget>
#
# The avatar at PROFILE_SIZE (128) with two cutout circular buttons over it:
# top-end "Change Avatar" (edit-avatar -> AvatarSelector, which is
# edit/avatar.rb) and bottom-end "Remove Avatar" (delete-avatar, which nulls the
# avatar chunk and is disabled when there is no avatar). It is built from the
# whole Contact rather than from the persona's chunk -- it edits the contact's
# most relevant avatar chunk -- so although it renders inside each PersonaEditor
# it is effectively contact-wide.
#
# ROUTE GAP: delete-avatar has no route in the plan. edit/avatar.rb is the
# selector and edit/avatar/crop.rb is the crop, but "Remove Avatar" is a
# separate mutation; it wants a DELETE on edit/avatar.rb.
