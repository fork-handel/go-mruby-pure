# frozen_string_literal: true

# /_apps/contacts/import — Import Contacts [modal]
#
# Contacts: data/ui/contacts-import-dialog.blp, src/contacts-import-dialog.vala, src/contacts-import-operation.vala,
# src/io/contacts-io-vcard-parser.vala
#
# Parses the chosen vCard files, says what it found in each, and offers Import or Cancel --
# there is no address book to choose: ImportOperation writes to the primary store
# unconditionally, so a picker here would be a new feature, not a port.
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
# data/ui/contacts-import-dialog.blp
#
#   <Adw.Dialog id="ContactsImportDialog">
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top">
#         <Gtk.Button slot="start" />
#         <Gtk.Button slot="end" />
#       </Adw.HeaderBar>
#       <Adw.PreferencesPage slot="content" id="page" />
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# Titled "Import Contacts". The start button is "_Cancel" (window.close); the end button
# is the suggested-action "_Import", which activates the dialog's own installed "import"
# action and is disabled while nothing has parsed. The page is empty in the Blueprint.
#
# src/contacts-import-dialog.vala — one group per file, appended as each file is handled
#
#   <Adw.PreferencesPage id="page">
#     <Adw.PreferencesGroup>
#       <Adw.Spinner />
#       <Gtk.Label />
#       <Adw.ActionRow />
#       ...
#     </Adw.PreferencesGroup>
#     ...
#   </Adw.PreferencesPage>
#
# Those three children are the group's three states, not three things shown at once.
# Adw.Spinner is added while the file parses and removed after. Gtk.Label carries the
# "error" style and one of three messages: "An error occurred reading the selected file"
# (the file's display name could not even be queried), "An error occurred reading the
# file '%s'" (the parse threw), or "The imported file does not seem to contain any
# contacts" (it parsed to zero). One Adw.ActionRow per parsed contact, titled with its
# display_name — that is the whole preview; no fields, no avatar, no per-contact opt-out.
#
# With more than one file the group takes the file's display name as its title and
# "Found %u contact(s)" as its description; with a single file it gets neither, so the
# rows sit in one unlabelled group. The page's own description is "Processing
# contacts..." until something parses, then "By continuing, you will import %u
# contact(s)" over the flattened total.
#
# src/contacts-app.vala (on_import) — the step that precedes the dialog
#
#   <Gtk.FileDialog />
#
# Titled "Select contact file", accept label "Import", modal, one filter named "vCard
# files" matching *.vcf and *.vcard, and open_multiple — which is why the dialog above is
# a list of groups rather than a single group. Upstream the chooser happens before the
# dialog exists; here the dialog has to own the file input (drop target plus a file
# input) because there is no OS chooser to hand it a list of files.
#
# Parsing, for what the two steps mean: Io.ParseOperation
# (src/io/contacts-io-parse-operation.vala) spawns gnome-contacts-parser, reads a
# GVariant "aa{sv}" off its stdout and deserialises that into Contact objects, dropping
# any that came out with zero fields. Io.VCardParser
# (src/io/contacts-io-vcard-parser.vala) is what that subprocess runs: it slices the
# input on BEGIN:VCARD / END:VCARD, builds an E.VCard per slice, and switches on each
# attribute name (FN, N, NICKNAME, EMAIL, TEL, ...) into the matching chunk. The
# subprocess is out of scope per the inventory; the two-step shape — parse, show what was
# found, then commit — is what this route keeps.
#
# Evolution Data Server, and the route plan:
#
# - the dialog does NOT ask which address book to import into. The scaffolded prose above
#   says it does; the sources say otherwise. ImportOperation
#   (src/contacts-import-operation.vala) calls contact.apply_changes on
#   store.aggregator.primary_store unconditionally, so the target is whatever
#   preferences.rb / setup.rb last made the default, and the only choice this surface
#   offers is import-or-cancel. Adding a book picker here would be a new feature, not a
#   port; the honest port is to name the destination book and link to preferences.
# - that primary store is a folks/EDS notion. Here the destination is the default
#   collection, which is the same value preferences/primary.rb writes.
# - ImportOperation is an Operation with reversable = false and _undo throwing
#   NOT_SUPPORTED, so its toast is a plain "Imported %u contact(s)" with no Undo —
#   unlike delete, link and unlink, this one does not get an operations/[operationId]
#   route.
