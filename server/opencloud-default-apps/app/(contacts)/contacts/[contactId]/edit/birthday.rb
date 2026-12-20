# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/edit/birthday — Birthday [modal]
#
# Contacts: src/contacts-contact-editor.vala (BirthdayEditor), data/ui/contacts-birthday-editor.blp
#
# Picks this contact's birthday, day and month with an optional year.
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
# SITS OVER: contacts/:contactId/edit, the editor on an existing contact (UiState.UPDATING),
# so remove_group is visible whenever the contact already has a birthday.
#
# data/ui/contacts-birthday-editor.blp
#
#   <Adw.Dialog id="ContactsBirthdayEditor">
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar>
#         <Gtk.Button slot="start" />
#         <Gtk.Button slot="end" id="ok_button" />
#       </Adw.HeaderBar>
#       <Adw.PreferencesPage slot="content">
#         <Adw.PreferencesGroup>
#           <Adw.SpinRow id="day_spin" />
#           <Adw.ComboRow id="month_combo" />
#           <Adw.SpinRow id="year_spin" />
#         </Adw.PreferencesGroup>
#         <Adw.PreferencesGroup id="remove_group">
#           <Adw.ButtonRow />
#         </Adw.PreferencesGroup>
#       </Adw.PreferencesPage>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# A 360-wide Adw.Dialog titled "Set Birthday", with its own header bar that
# shows neither set of window controls: "_Cancel" (window.close) at the start,
# "_Set" (ok_button, suggested-action) at the end. Three rows -- Day, Month,
# Year -- then a second group holding one destructive "Remove Birthday"
# Adw.ButtonRow, which is visible only when there already is a birthday.
#
# src/contacts-contact-editor.vala -- BirthdayEditor
#
# The rows are not a date picker: day_spin and year_spin are Adw.SpinRows
# (1..31 and 1800..3000) and month_combo is an Adw.ComboRow over a Gtk.StringList
# of the twelve month names, built by formatting "%B" so they are localised.
# day_spin's upper bound is recomputed on every month or year change -- 30 for
# April/June/September/November, 29 or 28 for February by the Gregorian leap
# rule, 31 otherwise -- so the year matters even though it is the optional part.
#
# Opening converts the stored UTC birthday to local time to seed the three rows,
# and defaults to today when there is none. "_Set" composes a local DateTime at
# midnight, converts it to UTC, emits changed() and closes; "Remove Birthday"
# emits changed() with a null birthday and closes. There is no apply-on-change:
# the dialog is a single commit, so this route is a PATCH (or a DELETE for
# remove) on the birthday chunk and closing returns to the editor.
#
# src/contacts-contact-editor.vala -- the row that opens it
#
#   <ContactEditorProperty>
#     <Adw.ActionRow>
#       <Gtk.Image slot="prefix" />
#       <Gtk.Image slot="suffix" />
#     </Adw.ActionRow>
#   </ContactEditorProperty>
#
# The editor's birthday property: an activatable Adw.ActionRow with a go-next
# suffix, whose subtitle is the birthday formatted in local time ("%x") and
# blank when unset. Activating it is what presents this dialog.
