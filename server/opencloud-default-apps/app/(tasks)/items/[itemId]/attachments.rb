# frozen_string_literal: true

# /_apps/tasks/items/[itemId]/attachments — Attachments [modal]
#
# Planify: src/Widgets/Attachments.vala, src/Widgets/AttachmentRow.vala
#
# The files hung off one task, and the place new ones are added: the item id picks the task, and the rows are its
# attachments in insertion order.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Widgets/Attachments.vala
#
#   Planify has no attachments dialog: this widget is inlined into the task
#   detail pane (and into the expanded <ItemRow>), so the route's dialog shell
#   has no Planify counterpart, and the header box below is what becomes the
#   DialogHeader. There are no action buttons — add_button opens a
#   Gtk.FileDialog, each row deletes itself, and nothing is committed on close.
#
#   <Adw.Bin id="Attachments">
#     <Gtk.Box id="content">
#       <Gtk.Box id="headerbox">
#         <Gtk.Label />
#         <Gtk.Label id="count_label" />
#         <LoadingButton id="add_button" />
#       </Gtk.Box>
#       <Adw.Bin id="listbox_card">
#         <Gtk.ListBox id="listbox">
#           <AttachmentRow />
#           <Gtk.Grid slot="placeholder">
#             <Gtk.Label />
#           </Gtk.Grid>
#         </Gtk.ListBox>
#       </Adw.Bin>
#     </Gtk.Box>
#   </Adw.Bin>
#
#   listbox_card is also a Gtk.DropTarget, so files dropped on the list upload
#   the same way the file dialog's selection does.
#
# src/Widgets/AttachmentRow.vala
#
#   <Gtk.ListBoxRow id="AttachmentRow">
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Box id="content_box">
#         <Gtk.Image />
#         <Gtk.Label id="name_label" />
#         <LoadingButton id="close_button" />
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
#   The row itself opens the file; close_button deletes the attachment with no
#   confirmation.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    @reui/use-file-upload
# shadcn  dialog  attachment  item  empty  button  spinner  sonner
# note    Planify inlines this as an Adw.Bin with no dialog, so the modal shell is the port's own
#         invention and headerbox becomes the DialogHeader. Upload needs a target: it posts to
#         attachments+api.rb, since Planify's path is local-file only. attachment covers the
#         listbox_card Gtk.DropTarget; empty is the placeholder.
