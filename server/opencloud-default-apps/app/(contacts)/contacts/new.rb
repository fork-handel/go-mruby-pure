# frozen_string_literal: true

# /_apps/contacts/contacts/new — New Contact
#
# Contacts: src/contacts-contact-editor.vala, src/contacts-contact-pane.vala (UiState.CREATING),
# src/core/contacts-contact.vala
#
# The editor on a blank contact: name, avatar, and one empty row per property chunk, with Done
# creating it in the default address book.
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
# This is the SAME widget tree as contacts/[contactId]/edit.rb -- one
# ContactEditor in the pane stack's contact-editor-page, built by the same
# construct bodies. That file carries the full tree (ContactEditor,
# PersonaEditor, ContactEditorGroup, ContactEditorProperty, EditableAvatar,
# AddressEditor, TypeComboRow and every per-property row); this one records the
# skeleton and only what UiState.CREATING changes.
#
# src/contacts-contact-editor.vala + data/ui/contacts-contact-pane.blp
#
#   <Adw.Bin id="ContactsContactPane">
#     <Gtk.Stack id="stack">
#       <Gtk.StackPage id="contact_editor_page">
#         <Gtk.ScrolledWindow slot="child" id="contact_editor_view">
#           <Adw.Clamp id="contact_editor_clamp">
#             <Gtk.Box id="contact_editor_box">
#               <ContactEditor>
#                 <PersonaEditor>
#                   <EditableAvatar />
#                   <ContactEditorProperty />
#                   <ContactEditorGroup />
#                   <Adw.PreferencesGroup>
#                     <Adw.ButtonRow />
#                   </Adw.PreferencesGroup>
#                 </PersonaEditor>
#               </ContactEditor>
#             </Gtk.Box>
#           </Adw.Clamp>
#         </Gtk.ScrolledWindow>
#       </Gtk.StackPage>
#     </Gtk.Stack>
#   </Adw.Bin>
#
# What differs from UiState.UPDATING (src/contacts-main-window.vala
# new_contact() / on_ui_state_changed(), src/contacts-contact-pane.vala
# new_contact(), src/core/contacts-contact.vala Contact.empty()):
#
# - Header bar: the same two buttons appear (cancel_button -> win.cancel,
#   done_button -> win.edit-contact-save) and the same ones are hidden
#   (contact_sheet_buttons, add_button, primary_menu_button,
#   show_end_title_buttons), but done_button is labelled "_Add" instead of
#   "_Done". The page title is "New Contact", not "Editing %s".
# - The contact list's selection is cleared first (unselect_all), and
#   content_box.show_content is forced on so the pane is visible with nothing
#   selected behind it. Cancelling returns to UiState.NORMAL (nothing selected,
#   none-selected-page), where cancelling an edit returns to UiState.SHOWING.
# - Contact.empty() has no individual and no personas, so ContactEditor builds
#   exactly ONE PersonaEditor, with persona == null, and never emits a persona
#   store Gtk.Label. The multi-persona stack and the store headings are
#   structurally unreachable here; unlink has nothing to act on.
# - With persona == null, ensure_chunks() creates a chunk for all of
#   SUPPORTED_PROPERTIES rather than for the persona's writeable_properties, so
#   every supported row exists from the start.
# - Every row is empty: the always-shown rows are an empty EditableAvatar (its
#   delete-avatar button disabled), one empty full-name Adw.EntryRow, one empty
#   email ContactEditorGroup and one empty phone ContactEditorGroup -- each
#   group holding exactly one empty child, because BinChunk keeps one. Nothing
#   is non-empty, so the "if filled in" filter contributes nothing and "_Show
#   More" is the only way to reach birthday, nickname, notes, addresses, roles
#   and urls.
# - The birthday ActionRow therefore has no subtitle, and is only reachable
#   after "_Show More"; it opens contacts/new/birthday.
# - Address book: there is no persona to save back into, so apply_changes()
#   creates one in store.aggregator.primary_store -- the default address book,
#   the one preferences/primary.rb sets. UiState.CREATING has no book picker.
# - Saving goes to UiState.NORMAL, not SHOWING, and then selects the individual
#   that applying the changes produced (find_individual_for_id) and scrolls the
#   list to it. So this route's POST redirects to contacts/:contactId.
#
# ROUTE GAP, same as the edit route: EditableAvatar's delete-avatar ("Remove
# Avatar") has no route -- new/avatar.rb is the selector, new/avatar/crop.rb the
# crop, and the removal wants a DELETE on new/avatar.rb.

# The editor on a blank contact. Upstream there is no add-row control: BinChunk
# keeps one empty child, so filling the last row spawns the next and clearing a
# row's text deletes the value. The form does the same.
#
# A dialog over the list rather than the content pane gnome-contacts fills,
# because that is how this family of apps spells a create -- app/(tasks)'
# items/new is the same shape. The list behind it is a real render: the shared
# props fill it whatever page is underneath.
get "/" do
  back = request.referer.to_s

  unless back.start_with?(BASE_PATH)
    back = "#{BASE_PATH}/"
  end

  render_modal(
    background:       "index",
    background_props: {},
    component:        "contacts/new",
    props:            {},
    url:              back
  )
end

# Creating answers at the collection's address upstream; here the card's href
# is chosen by the client, so the new contact's own url is known and is where
# this redirects.
post "/" do
  full = params["full_name"].to_s.strip

  # Only the chunks the editor builds: no avatar, which is its own route, and no alias or structured name, which gnome-contacts edits nowhere.
  vcard = ::Vcard::Vcard::Maker.make2 do |maker|
    # The editor edits one name, and N is what a surname sort reads, so the last word is the family name and the rest the given one -- which is also how the Maker spells FN back.
    words = full.split(/\s+/)

    maker.add_name do |name|
      name.family = words.length > 1 ? words.last : ""
      name.given = words.length > 1 ? words[0..-2].join(" ") : full
    end

    Array(params["emails"]).reject{|email| email["value"].to_s.strip.empty?}.each do |email|
      maker.add_email(email["value"].to_s.strip) do |field|
        field.location = email["type"].to_s.downcase unless email["type"].to_s.strip.empty?
      end
    end

    Array(params["phones"]).reject{|phone| phone["value"].to_s.strip.empty?}.each do |phone|
      maker.add_tel(phone["value"].to_s.strip) do |field|
        field.location = phone["type"].to_s.downcase unless phone["type"].to_s.strip.empty?
      end
    end

    Array(params["urls"]).reject{|url| url["value"].to_s.strip.empty?}.each do |url|
      maker.add_field(::Vcard::DirectoryInfo::Field.create("URL", url["value"].to_s.strip))
    end

    Array(params["addresses"]).reject do |address|
      CardDAV::Card::ADDRESS_KEYS.all?{|key| address[key].to_s.strip.empty?}
    end.each do |address|
      maker.add_addr do |field|
        field.street = address["street"].to_s
        field.extended = address["extension"].to_s
        field.locality = address["locality"].to_s
        field.region = address["region"].to_s
        field.postalcode = address["postal_code"].to_s
        field.pobox = address["po_box"].to_s
        field.country = address["country"].to_s
        field.location = address["type"].to_s.downcase unless address["type"].to_s.strip.empty?
      end
    end

    Array(params["roles"]).each do |role|
      maker.add_field(::Vcard::DirectoryInfo::Field.create("ORG", role["organisation"].to_s)) unless role["organisation"].to_s.strip.empty?
      maker.add_field(::Vcard::DirectoryInfo::Field.create("TITLE", role["title"].to_s)) unless role["title"].to_s.strip.empty?
    end

    {"NICKNAME" => "nickname", "BDAY" => "birthday", "NOTE" => "note"}.each do |property, key|
      maker.add_field(::Vcard::DirectoryInfo::Field.create(property, params[key].to_s)) unless params[key].to_s.strip.empty?
    end
  end

  user = dav_user
  created = CARDDAV.authenticated(user, dav_password(user)).address_book(user).create(vcard)

  halt(502, "could not reach the address book") unless created

  status(303)
  headers("location" => "#{BASE_PATH}/contacts/#{CardDAV.escape(created.name)}")
  ""
end

__END__

export { ContactEditor as default } from "@/components/contacts/contact-editor"
