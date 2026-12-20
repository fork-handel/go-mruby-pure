# frozen_string_literal: true

# /_apps/tasks/pickers/status — Status [modal]
#
# Planify: core/Widgets/StatusButton.vala
#
# A task's status, as a two-item popover on a card-styled menu button: To Do or Complete, emitted
# as changed(bool) and written through to item.completed.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# core/Widgets/StatusButton.vala
#
#   <Adw.Bin>
#     <Gtk.MenuButton>
#       <Gtk.Grid>
#         <Gtk.Image id="status_image" />
#         <Gtk.Label id="title_label" />
#         <Gtk.Label id="value_label" />
#       </Gtk.Grid>
#       <Gtk.Popover slot="popover">
#         <Gtk.Box>
#           <ContextMenu.MenuItem />
#           <ContextMenu.MenuItem />
#         </Gtk.Box>
#       </Gtk.Popover>
#     </Gtk.MenuButton>
#   </Adw.Bin>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  dropdown-menu  badge
# note    two items, To Do / Complete; upstream a popover on a menu button, so it renders in
#         place on the item views rather than as its own dialog.
