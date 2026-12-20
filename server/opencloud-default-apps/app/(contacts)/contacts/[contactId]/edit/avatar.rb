# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/edit/avatar — Select Avatar [modal]
#
# Contacts: data/ui/contacts-avatar-selector.blp, src/contacts-avatar-selector.vala, src/contacts-editable-avatar.vala
#
# Picks this contact's avatar: its own existing avatar chunks, the shipped stock faces, the
# file chooser, or the camera. There is no generated-colour grid -- the initials-and-colour
# avatar is only Adw.Avatar's fallback for a contact with no image, never a cell in the grid.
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
# src/contacts-avatar.vala — Avatar, Vala-built
#
#   <Adw.Bin id="ContactsAvatar">
#     <Adw.Avatar slot="child" />
#   </Adw.Bin>
#
# data/ui/contacts-editable-avatar.blp — the affordance that opens this
# dialog. ContactEditor builds it, so it is edit.rb's tree; it is here because
# the edit-avatar action is the only way in. The overlay's own child is an
# <Avatar>, set in Vala rather than in the .blp.
#
#   <Gtk.Widget id="ContactsEditableAvatar">
#     <Gtk.Overlay id="overlay">
#       <Adw.Bin slot="overlay">
#         <Gtk.Button />
#       </Adw.Bin>
#       <Adw.Bin slot="overlay">
#         <Gtk.Button />
#       </Adw.Bin>
#     </Gtk.Overlay>
#   </Gtk.Widget>
#
# Where thumbnail_grid's cells come from at runtime (update_thumbnail_grid, all
# Vala — none of this is in the .blp):
#
#   - the contact's own avatar chunks: a ChunkFilter for "avatar" over the
#     Contact model, each loaded at 128px into a Gdk.Texture. A linked contact
#     has one chunk per persona, so the grid opens on the avatars it has.
#   - the stock faces: Utils.get_stock_avatars() lists every file in
#     <system data dir>/pixmaps/faces. Shipped image files, NOT a
#     generated-colour grid — the generated initials-and-colour avatar is only
#     Adw.Avatar's fallback for a contact with no image, and is never a cell
#     here. Our equivalent is whatever set of stock images we serve.
#   - nothing else. There is no camera page and no file-chooser page, in the
#     grid or anywhere else in this dialog.
#
# Both ActionBar buttons leave the dialog rather than switching a page in it:
#
#   - camera_button -> CropDialog.for_portal: an xdg-desktop-portal camera
#     request plus a GStreamer pipewiresrc -> gtk4paintablesink pipeline whose
#     live paintable becomes the crop area's image. The button is insensitive
#     with a "No Camera Detected" tooltip when Xdp.Portal reports no camera.
#     The camera is therefore a live feed inside the crop dialog, not a page of
#     its own: avatar/crop is where it lands.
#   - "Select a File…" -> a native Gtk.FileDialog. No widget tree and no route
#     of its own: it is the platform file picker (an <input type="file"> here),
#     filtered to every Gdk.Pixbuf-readable format and opening in XDG Pictures.
#     The file is decoded to a texture and handed to CropDialog.for_paintable;
#     a decode failure raises an Adw.AlertDialog instead.
#
# Clicking a cell only selects it; double-click, or Done, fires "set-avatar",
# which PNG-encodes the selected texture into the contact's most relevant
# "avatar" chunk (creating one if there is none) and destroys the dialog. It
# does NOT persist — the editor's own save writes the chunk.
