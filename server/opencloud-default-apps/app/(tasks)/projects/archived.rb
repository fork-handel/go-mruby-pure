# frozen_string_literal: true

# /_apps/tasks/projects/archived — Archived Projects [modal]
#
# Planify: src/Dialogs/ManageProjects.vala, src/Widgets/ProjectItemRow.vala
#
# The app menu's "Archived Projects": one row per project returned by
# `Services.Store.get_all_projects_archived`, each carrying a menu with Unarchive and Delete
# Project, and the dialog closes itself once the last archived project has been unarchived, so an
# empty state is never shown — ProjectItemRow is shared with the project picker, but this dialog
# builds it in its "menu" variant, which swaps the picker's checkmark for that menu button.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/ManageProjects.vala
#
#   <Adw.Dialog>
#     <Adw.ToolbarView>
#       <Adw.HeaderBar />
#       <ScrolledWindow id="scrolled_window" slot="content">
#         <Gtk.Box id="content_box">
#           <Adw.Bin id="listbox_card">
#             <Gtk.ListBox id="listbox">
#               <ProjectItemRow />
#             </Gtk.ListBox>
#           </Adw.Bin>
#         </Gtk.Box>
#       </ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# src/Widgets/ProjectItemRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Box id="content_box">
#         <IconColorProject id="icon_project" />
#         <Gtk.Label id="name_label" />
#         <Gtk.MenuButton id="menu_button">
#           <Gtk.Popover id="menu_popover">
#             <Gtk.Box id="menu_box">
#               <ContextMenu.MenuItem />
#               <ContextMenu.MenuItem />
#             </Gtk.Box>
#           </Gtk.Popover>
#         </Gtk.MenuButton>
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
# core/Widgets/IconColorProject.vala
#
#   <Adw.Bin id="IconColorProject">
#     <Gtk.Stack id="stack">
#       <CircularProgressBar slot="color" />
#       <Gtk.Label slot="emoji" />
#       <Gtk.Image slot="inbox" />
#     </Gtk.Stack>
#   </Adw.Bin>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   list-9
# reui    @reui/frame  @reui/icon-tile
# shadcn  dialog  item  dropdown-menu  button  separator  progress
# note    Rows in one frame, each an icon-tile (emoji or colour `progress` disc) plus a per-row
#         dropdown-menu with Unarchive / Delete Project. No `empty` — the dialog closes when the last
#         archived project leaves.
