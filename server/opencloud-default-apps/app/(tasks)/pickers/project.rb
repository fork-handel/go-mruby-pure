# frozen_string_literal: true

# /_apps/tasks/pickers/project — Move to [modal]
#
# Planify: src/Dialogs/ProjectPicker.vala, core/Widgets/ProjectPicker, core/Widgets/SectionPicker,
# core/Widgets/IconColorProject.vala
#
# Picks the project a task or section moves to, and the constructor decides the list:
# `ProjectPicker.for_projects ()` passes no source, so the list is every visible,
# non-archived project across every account, led by the local Inbox and grouped under
# a header per source (`source.header_text`); `ProjectPicker.for_source (source)`
# scopes the list to that one account, drops the Inbox row, and labels the single
# group "Projects" — which is what keeps a CalDAV or Nextcloud task from being moved
# somewhere its server cannot follow. Both are titled "Move", both take the current
# `project` to show the checkmark against, and both emit `changed (type, id)`; callers
# read `type == "project"` as a project move and anything else as a section id.
# Call sites, all presenting over `main_window`, so each is the background page:
# for_projects — src/Widgets/MultiSelectToolbar.vala (the multi-select bar, over
# whichever list or board view is selecting) and src/Layouts/ItemRow.vala's completed
# row menu. for_source — src/Layouts/SectionRow.vala (projects/[projectId]/list) and
# src/Layouts/SectionBoard.vala (projects/[projectId]/board), both moving a whole
# section. Choosing by the task's own project — src/Layouts/ItemRow.vala,
# src/Layouts/ItemBoard.vala and src/Layouts/ItemSidebarView.vala all branch the same
# way: for_projects when the task sits in the Inbox, for_source (item.source)
# otherwise, over the list view, the board view, or items/[itemId] respectively.
# Two embedded shells are NOT this dialog: ProjectPickerPopover, the popover
# ProjectPickerButton hangs off in QuickAddCore (which pairs it with its own sections
# popover, so a project and a section are chosen together), and
# `ProjectPickerCore.with_multiselect ()` in src/Views/Filter.vala, where the same
# list grows checkboxes and emits `multiselect_changed (ids)` to filter a view by
# project rather than move anything. SectionPicker / SectionButton are the sibling
# section-only popover used by the item detail card.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/ProjectPicker.vala
#
#   <Adw.Dialog>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top" />
#       <ProjectPickerCore slot="content" />
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# core/Widgets/ProjectPicker/ProjectPickerCore.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView slot="child">
#       <Gtk.Revealer id="search_entry_revealer" slot="top">
#         <Gtk.SearchEntry />
#       </Gtk.Revealer>
#       <Gtk.ScrolledWindow slot="content">
#         <Gtk.ListBox id="listbox">
#           <Gtk.Box slot="header">
#             <Gtk.Label />
#             <Gtk.Separator />
#           </Gtk.Box>
#           <ProjectPickerRow />
#         </Gtk.ListBox>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
# core/Widgets/ProjectPicker/ProjectPickerRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Box>
#         <Gtk.CheckButton id="checkbox" />
#         <IconColorProject id="icon_project" />
#         <Gtk.Label id="name_label" />
#         <Gtk.Revealer id="selected_revealer">
#           <Gtk.Image />
#         </Gtk.Revealer>
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
# core/Widgets/IconColorProject.vala
#
#   <Adw.Bin>
#     <Gtk.Stack id="stack">
#       <CircularProgressBar slot="color" />
#       <Gtk.Label id="emoji_label" slot="emoji" />
#       <Gtk.Image id="inbox_icon" slot="inbox" />
#     </Gtk.Stack>
#   </Adw.Bin>
#
# core/Widgets/ProjectPicker/ProjectPickerPopover.vala
#
#   <Gtk.Popover>
#     <ProjectPickerCore />
#   </Gtk.Popover>
#
# core/Widgets/ProjectPicker/ProjectPickerButton.vala
#
#   <Adw.Bin>
#     <Gtk.Box>
#       <Gtk.MenuButton id="project_button">
#         <ProjectPickerPopover slot="popover" />
#         <Gtk.Box>
#           <IconColorProject id="icon_project" />
#           <Gtk.Label id="name_label" />
#         </Gtk.Box>
#       </Gtk.MenuButton>
#       <Gtk.Revealer id="section_box_revealer">
#         <Gtk.Box>
#           <Gtk.Label />
#           <Gtk.MenuButton>
#             <Gtk.Label id="section_label" />
#             <Gtk.Popover id="sections_popover" slot="popover">
#               <Adw.ToolbarView>
#                 <Gtk.SearchEntry slot="top" />
#                 <Gtk.ScrolledWindow slot="content">
#                   <Gtk.ListBox id="sections_listbox">
#                     <SectionPickerRow />
#                     <Gtk.Box slot="placeholder">
#                       <Gtk.Revealer id="add_section_revealer">
#                         <Gtk.Image />
#                       </Gtk.Revealer>
#                       <Gtk.Label id="placeholder_message_label" />
#                       <Gtk.Revealer id="spinner_revealer">
#                         <Adw.Spinner />
#                       </Gtk.Revealer>
#                     </Gtk.Box>
#                   </Gtk.ListBox>
#                 </Gtk.ScrolledWindow>
#               </Adw.ToolbarView>
#             </Gtk.Popover>
#           </Gtk.MenuButton>
#         </Gtk.Box>
#       </Gtk.Revealer>
#     </Gtk.Box>
#   </Adw.Bin>
#
# core/Widgets/SectionPicker/SectionPicker.vala
#
#   <Gtk.Popover>
#     <Adw.ToolbarView>
#       <Gtk.SearchEntry id="search_entry" slot="top" />
#       <Gtk.ScrolledWindow slot="content">
#         <Adw.Bin>
#           <Gtk.ListBox id="listbox">
#             <SectionPickerRow />
#           </Gtk.ListBox>
#         </Adw.Bin>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Gtk.Popover>
#
# core/Widgets/SectionPicker/SectionPickerRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Box>
#       <Gtk.Grid id="color_grid" />
#       <Gtk.Label id="name_label" />
#       <Gtk.Revealer>
#         <Gtk.Image />
#       </Gtk.Revealer>
#     </Gtk.Box>
#   </Gtk.ListBoxRow>
#
# core/Widgets/SectionPicker/SectionButton.vala
#
#   <Adw.Bin>
#     <Gtk.MenuButton>
#       <SectionPicker id="picker" slot="popover" />
#       <Gtk.Grid>
#         <Gtk.Image />
#         <Gtk.Label />
#         <Gtk.Label id="section_label" />
#       </Gtk.Grid>
#     </Gtk.MenuButton>
#   </Adw.Bin>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  dialog  command  checkbox  progress  avatar
# note    owns the picker: searchable list, one command group per source, checkmark on the
#         current project, checkboxes for the multiselect (Filter view) variant. Callers
#         sections/[sectionId]/move and the item moves only commit the chosen id.
