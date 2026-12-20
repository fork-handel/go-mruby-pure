# frozen_string_literal: true

# /_apps/contacts/contacts/new/avatar/crop — Crop Avatar [modal]
#
# Contacts: data/ui/contacts-crop-dialog.blp, src/contacts-crop-dialog.vala, src/cc-crop-area.c
#
# Squares off whatever image was chosen for the new contact.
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
# data/ui/contacts-crop-dialog.blp
#
#   <Adw.Dialog id="ContactsCropDialog">
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top">
#         <Gtk.Button slot="start" />
#         <Gtk.Button slot="end" id="done_button" />
#       </Adw.HeaderBar>
#       <CcCropArea slot="content" id="crop_area" />
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# src/cc-crop-area.c, src/cc-crop-area.h — CcCropArea has NO widget tree: a C
# GtkWidget subclass that draws itself and owns a drag gesture and a motion
# controller, with no children, no template and no .blp. It offers a paintable
# in, an always-square crop rect drawn as a circular cutout, a min size and
# create_texture() out. The full API and behaviour notes live in
# contacts/[contactId]/edit/avatar/crop.rb.
#
# Same dialog as contacts/[contactId]/edit/avatar/crop. It sits over
# contacts/new/avatar — the selector over contacts/new — rather than over the
# editing one, and with no contactId yet the cropped PNG goes into the unsaved
# draft's avatar chunk instead of an existing contact's, reaching a persona
# only on the create POST. Both entry points (camera, chosen file) are the
# same here as there.
