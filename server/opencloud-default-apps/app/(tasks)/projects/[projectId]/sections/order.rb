# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/sections/order — Manage Section Order [modal]
#
# Planify: src/Dialogs/ManageSectionOrder.vala, src/Widgets/SectionsOrderPopover.vala, src/Widgets/SectionItemRow.vala
#
# Reordering a project's sections by drag and drop, and dealing with its archived
# ones: Planify does this job in two shells, the Adw.Dialog ManageSectionOrder
# (reached from "Manage Sections" in the project header menu in Views/Project/Project
# .vala and in the section context menus in Layouts/SectionRow.vala and
# Layouts/SectionBoard.vala) and the Gtk.Popover SectionsOrderPopover; what either
# shows is project.sections sorted by section_order, with project.sections_archived
# revealed underneath and a placeholder standing in when the project has no sections
# at all, and a drop rewrites every row's section_order from its new index.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/ManageSectionOrder.vala
#
#   <Adw.Dialog>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top-bar" />
#       <ScrolledWindow slot="content">
#         <Gtk.Box slot="child">
#
#           <Gtk.Stack id="listbox_stack">
#             <Gtk.Box name="listbox">
#               <Adw.Bin>
#                 <Gtk.ListBox id="listbox" slot="child">
#                   <SectionItemRow />
#                 </Gtk.ListBox>
#               </Adw.Bin>
#               <Gtk.Label />
#             </Gtk.Box>
#             <Adw.StatusPage name="placeholder">
#               <Gtk.Button slot="child" />
#             </Adw.StatusPage>
#           </Gtk.Stack>
#
#           <Gtk.Revealer>
#             <Gtk.Box slot="child">
#               <Gtk.Label />
#               <Adw.Bin>
#                 <Gtk.ListBox id="archived_listbox" slot="child">
#                   <SectionItemRow />
#                 </Gtk.ListBox>
#               </Adw.Bin>
#             </Gtk.Box>
#           </Gtk.Revealer>
#
#         </Gtk.Box>
#       </ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# src/Widgets/SectionsOrderPopover.vala
#
#   <Gtk.Popover>
#     <Gtk.Box slot="child">
#       <Gtk.ListBox id="listbox">
#         <SectionsOrderItem />
#       </Gtk.ListBox>
#       <MenuSeparator />
#       <MenuItem />
#     </Gtk.Box>
#   </Gtk.Popover>
#
#   <SectionsOrderItem>
#     <Gtk.Grid id="handle_grid" slot="child">
#       <Gtk.Box>
#         <Gtk.Image />
#         <Gtk.Label />
#         <Gtk.Switch />
#       </Gtk.Box>
#     </Gtk.Grid>
#   </SectionsOrderItem>
#
# src/Widgets/SectionItemRow.vala
#
#   <SectionItemRow>
#     <Gtk.Revealer id="main_revealer" slot="child">
#       <ReorderChild id="reorder_child" slot="child">
#         <Gtk.Grid id="handle_grid">
#           <Gtk.Box>
#
#             -- widget_type "order" (the reorder list)
#             <Gtk.Image />
#             <Gtk.Label id="name_label" />
#
#             -- widget_type "menu" (the archived list)
#             <Gtk.Label id="name_label" />
#             <Gtk.MenuButton>
#               <Gtk.Popover slot="popover">
#                 <Gtk.Box slot="child">
#                   <MenuItem />
#                   <MenuItem />
#                 </Gtk.Box>
#               </Gtk.Popover>
#             </Gtk.MenuButton>
#
#             -- widget_type "picker" (not used by this view)
#             <Gtk.Label id="name_label" />
#             <Gtk.Revealer>
#               <Gtk.Image slot="child" />
#             </Gtk.Revealer>
#
#           </Gtk.Box>
#         </Gtk.Grid>
#       </ReorderChild>
#     </Gtk.Revealer>
#   </SectionItemRow>
#
# src/Widgets/ReorderChild.vala
#
#   <ReorderChild>
#     <Gtk.Revealer id="main_revealer" slot="child">
#       <Gtk.Box slot="child">
#         <Gtk.Revealer id="motion_top_revealer">
#           <Adw.Bin id="motion_top_grid" slot="child" />
#         </Gtk.Revealer>
#         <Gtk.Widget id="widget" />
#         <Gtk.Revealer id="motion_bottom_revealer">
#           <Adw.Bin id="motion_bottom_grid" slot="child" />
#         </Gtk.Revealer>
#       </Gtk.Box>
#     </Gtk.Revealer>
#   </ReorderChild>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   data-grid-drag-drop-1
# reui    @reui/sortable
# shadcn  dialog  item  collapsible  dropdown-menu  empty
# note    drop rewrites every row's section_order; archived sections in the collapsible group
#         below, each with the unarchive/delete menu. @reui/sortable not vendored yet.
