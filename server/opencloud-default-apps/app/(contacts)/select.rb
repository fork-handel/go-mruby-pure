# frozen_string_literal: true

# /_apps/contacts/select — %d Selected
#
# Contacts: data/ui/contacts-main-window.blp (actions_bar, selection_button), src/contacts-contact-selection-model.vala,
# src/contacts-ui-state.vala
#
# Selection mode: the list with checkboxes, the count in the pane title, and Export / Link /
# Delete in the revealed bottom bar.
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
# Selection mode builds no new widgets: it is the list pane with the revealer
# revealed, the row check buttons made visible, three header-bar buttons
# swapped and the pane title replaced by the count. Every widget below already
# exists in _layout.rb's tree; this route is which of them are shown.
#
# data/ui/contacts-main-window.blp — the header-bar buttons that swap. In
# UiState.SELECTING, select_cancel_button becomes visible and add_button,
# primary_menu_button and selection_button go away (on_ui_state_changed).
#
#   <Adw.HeaderBar slot="top" id="left_header">
#     <Gtk.Button slot="start" id="add_button" />
#     <Gtk.MenuButton slot="end" id="primary_menu_button" />
#     <Gtk.Button slot="end" id="selection_button" />
#     <Gtk.Button slot="end" id="select_cancel_button" />
#   </Adw.HeaderBar>
#
# data/ui/contacts-main-window.blp — the bottom bar. The revealer's child is
# structure, not a popup: it is always built, and reveal-child is bound to the
# state.
#
#   <Gtk.Revealer slot="bottom" id="actions_bar">
#     <Gtk.Box slot="child">
#       <Gtk.Box>
#         <Gtk.Button id="export_button" />
#         <Gtk.Button id="link_button" />
#       </Gtk.Box>
#       <Gtk.Box>
#         <Gtk.Button id="delete_button" />
#       </Gtk.Box>
#     </Gtk.Box>
#   </Gtk.Revealer>
#
# src/contacts-contact-list.vala — the row in selection mode. selection_mode
# is the check button's visibility, and "selected" is bound from the
# Gtk.ListItem, so the checkmark is the model's state and not the row's.
#
#   <Gtk.Box id="ContactListRow">
#     <Avatar />
#     <Gtk.Label />
#     <Gtk.CheckButton />
#     <Gtk.GestureClick />                        <!-- right-click marks -->
#     <Gtk.GestureLongPress />                    <!-- long-press marks -->
#   </Gtk.Box>
#
# src/contacts-contact-selection-model.vala — no widgets: one
# Gtk.SelectionModel that delegates to a Gtk.SingleSelection ("selected")
# outside this state and a Gtk.MultiSelection ("marked") inside it, over the
# same base model, so the list view never reloads when the mode changes.
#
# src/contacts-main-window.vala — on_marked_contacts_changed is where the
# count becomes the sidebar page title and where the three buttons' actions
# are enabled: delete and export at one or more marked, link at two or more.
