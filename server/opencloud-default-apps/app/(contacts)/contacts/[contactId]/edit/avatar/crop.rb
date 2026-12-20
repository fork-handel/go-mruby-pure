# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/edit/avatar/crop — Crop Avatar [modal]
#
# Contacts: data/ui/contacts-crop-dialog.blp, src/contacts-crop-dialog.vala, src/cc-crop-area.c
#
# Squares off whatever image was chosen.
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
# src/cc-crop-area.c, src/cc-crop-area.h — CcCropArea has NO widget tree
#
# It is a C GtkWidget subclass that draws itself in snapshot() and owns two
# event controllers (a drag gesture and a motion controller). No children, no
# template, no .blp — so there is nothing below it to break into components:
# it is one canvas. What it offers is an API and a behaviour, not a tree.
#
#   cc_crop_area_set_paintable (paintable)  the image, or the live camera feed
#   cc_crop_area_get_paintable ()
#   cc_crop_area_set_min_size (w, h)        CropDialog sets 48x48; it is also
#                                           the widget's own size request
#   cc_crop_area_create_texture ()          renders paintable + crop into a
#                                           GdkTexture
#
#   - the crop rect is ALWAYS SQUARE: every resize branch computes one
#     new_size and applies it to both width and height. There is no
#     aspect-ratio property and no free-form rect.
#   - it opens centred at 80% of the displayed image, floored at min size, and
#     is held in paintable coordinates, scaled to widget coordinates only for
#     drawing (get_scaled_crop).
#   - nine drag regions — inside (move) plus four edges and four corners —
#     each clamped to the image bounds and to min_size, with the matching
#     resize cursor set from the pointer position.
#   - drawn as: the image, then an inverted-alpha rounded-rect mask at radius
#     width/2 so the crop reads as a CIRCLE, the rest dimmed to 40% black, and
#     four corner tick marks on the square.
#   - the paintable may be live: a paintable without GDK_PAINTABLE_STATIC_SIZE
#     gets an invalidate-size handler, which is what keeps the camera working.
#
# So the port is a client-side canvas (or an <img> under an overlay): the
# square crop rect in source coordinates is the state, and what gets posted
# with the avatar is either that rect or the already-cropped PNG.
#
# "crop" (done_button) calls create_texture, closes, then emits `cropped`; the
# AvatarSelector that opened this takes the texture as its selection, fires
# set-avatar and closes itself too, so Done here dismisses both dialogs. Cancel
# is window.close, which on the camera path also tears the GStreamer pipeline
# down (CropDialog's `closed` handler).
#
# One thing the sources contradict: the .blp title is "Take a Picture" for both
# entry points, so the file-chooser path shows it too. Upstream slip — the
# title here says Crop Avatar.
