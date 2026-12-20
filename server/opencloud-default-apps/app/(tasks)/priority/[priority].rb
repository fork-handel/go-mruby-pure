# frozen_string_literal: true

# /_apps/tasks/priority/[priority] — Priority
#
# Planify: core/Objects/Filters/Priority.vala, src/Views/Filter.vala, core/Widgets/PriorityButton.vala
#
# One priority bucket, parameterised 1–4 (Priority.HIGH 4 down to Priority.NONE 1): Objects.Filters.Priority.get_default
# (priority) drives Store.get_items_by_priority (priority, false), the title text, flag icon and flag colour come from
# the Priority object rather than from a filter name, a task created from the MagicButton here is pre-set to that
# priority, and the view-settings button and project chip stay hidden.
# ── Planify's widget tree ──────────────────────────────────
#
# src/Views/Filter.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView slot="child">
#       <HeaderBar slot="top-bar">
#         <Gtk.Revealer id="view_setting_revealer">
#           <Gtk.Overlay>
#             <Gtk.MenuButton id="view_setting_button">
#               <Gtk.Popover slot="popover">
#                 <Gtk.Box>
#                   <ContextMenu.MenuItem id="delete_all_completed" />
#                 </Gtk.Box>
#               </Gtk.Popover>
#             </Gtk.MenuButton>
#             <Gtk.Revealer id="indicator_revealer" slot="overlay">
#               <Gtk.Grid />
#             </Gtk.Revealer>
#           </Gtk.Overlay>
#         </Gtk.Revealer>
#       </HeaderBar>
#       <Gtk.Overlay slot="content">
#         <Gtk.ScrolledWindow>
#           <Adw.Clamp slot="child">
#             <Gtk.Box>
#               <Gtk.Box id="title_box">
#                 <Gtk.Image id="title_icon" />
#                 <Gtk.Label id="title_label" />
#               </Gtk.Box>
#               <Gtk.Revealer id="project_filter_revealer">
#                 <Gtk.MenuButton id="project_filter_button">
#                   <Gtk.Popover slot="popover">
#                     <ProjectPickerCore />
#                   </Gtk.Popover>
#                 </Gtk.MenuButton>
#               </Gtk.Revealer>
#               <Gtk.Stack id="listbox_stack">
#                 <Gtk.Box id="listbox_box">
#                   <Gtk.ListBox id="listbox">
#                     <ItemSortFilter.header_box slot="header" />
#                     <ItemRow />
#                   </Gtk.ListBox>
#                   <Gtk.Revealer id="load_more_button_revealer">
#                     <Gtk.Button id="load_more_button" />
#                   </Gtk.Revealer>
#                 </Gtk.Box>
#                 <Adw.StatusPage id="listbox_placeholder" />
#               </Gtk.Stack>
#             </Gtk.Box>
#           </Adw.Clamp>
#         </Gtk.ScrolledWindow>
#         <MagicButton slot="overlay" />
#       </Gtk.Overlay>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
# core/Widgets/PriorityButton.vala
#
#   <Adw.Bin>
#     <Gtk.MenuButton id="button" slot="child">
#       <Gtk.Image id="priority_image" />
#       <Gtk.Grid id="card_grid">
#         <Gtk.Image id="priority_image" />
#         <Gtk.Label id="title_label" />
#         <Gtk.Label id="priority_label" />
#       </Gtk.Grid>
#       <Gtk.Popover id="priority_picker" slot="popover">
#         <Gtk.Box>
#           <ContextMenu.MenuItem id="priority_1_item" />
#           <ContextMenu.MenuItem id="priority_2_item" />
#           <ContextMenu.MenuItem id="priority_3_item" />
#           <ContextMenu.MenuItem id="priority_4_item" />
#         </Gtk.Box>
#       </Gtk.Popover>
#     </Gtk.MenuButton>
#   </Adw.Bin>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   data-grid-filtering-1  empty-state-11
# reui    @reui/data-grid  @reui/filters  @reui/frame
# shadcn  checkbox  badge  empty  collapsible  popover  dropdown-menu  pagination
# note    Store.get_items_by_priority([priority], false); title flag icon and colour come from the
#         Priority object, and PriorityButton is the dropdown-menu + badge pair. New task pre-set to
#         [priority]. View-settings dropdown-menu holds only Delete All Completed.
