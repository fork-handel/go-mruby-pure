# frozen_string_literal: true

# /_apps/contacts/contacts/new/avatar — Select Avatar [modal]
#
# Contacts: data/ui/contacts-avatar-selector.blp, src/contacts-avatar-selector.vala, src/contacts-editable-avatar.vala
#
# Picks the new contact's avatar: the shipped stock faces, the file chooser, or the camera.
# There is no generated-colour grid -- the initials-and-colour avatar is only Adw.Avatar's
# fallback for a contact with no image, never a cell in the grid.
# ── gnome-contacts' widget tree ────────────────────────────────────────────
#
# COMPONENT NAMES ONLY, extracted from the Blueprint sources named below --
# properties, bindings, styles and handlers are dropped. This is the STRUCTURE
# to rebuild, not a prescription: an Adw.ActionRow is a GTK list row, and what
# it becomes in shadcn/reui is the next decision, not one this records.
#
# Adw.* is libadwaita, which is where the patterns live (PreferencesPage ->
# PreferencesGroup -> ActionRow is GNOME's settings idiom). Gtk.* is plain
# GTK. A bare <Name> with no prefix is one of gnome-contacts' own widgets, and
# gets its own tree below if this view is where it is built.
#
# data/ui/contacts-avatar-selector.blp
#
#   <Adw.Dialog id="ContactsAvatarSelector">
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top">
#         <Gtk.Button slot="start" />
#         <Gtk.Button slot="end" id="done_button" />
#       </Adw.HeaderBar>
#       <Gtk.ScrolledWindow slot="content">
#         <Gtk.Viewport>
#           <Gtk.Box>
#             <Gtk.FlowBox id="thumbnail_grid" />
#           </Gtk.Box>
#         </Gtk.Viewport>
#       </Gtk.ScrolledWindow>
#       <Gtk.ActionBar slot="bottom">
#         <Gtk.Box slot="center">
#           <Gtk.Button id="camera_button" />
#           <Gtk.Button />
#         </Gtk.Box>
#       </Gtk.ActionBar>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# src/contacts-avatar-selector.vala — Thumbnail, one grid cell, Vala-built
#
#   <Gtk.FlowBoxChild id="Thumbnail">
#     <Avatar slot="child" />
#   </Gtk.FlowBoxChild>
#
# Same dialog as contacts/[contactId]/edit/avatar, where the full notes live
# (what fills thumbnail_grid, which parts are Vala-built rather than Blueprint,
# and where the camera and file buttons go). It sits over contacts/new —
# ContactEditor on a blank contact — instead of over contacts/:contactId/edit,
# and with no contactId yet there are no existing avatar chunks to show, so the
# grid is the stock faces alone and "set-avatar" writes the PNG into the unsaved
# draft, which only reaches a persona on the create POST.
