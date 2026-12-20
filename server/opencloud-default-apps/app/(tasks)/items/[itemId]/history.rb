# frozen_string_literal: true

# /_apps/tasks/items/[itemId]/history — Change History [modal]
#
# Planify: src/Dialogs/ItemChangeHistory.vala, src/Widgets/ItemChangeHistoryRow.vala
#
# Every recorded change to one task, newest first: the item id picks the task, and the rows are its ObjectEvent log,
# fetched a week at a time as the list is scrolled.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/ItemChangeHistory.vala
#
#   <Adw.Dialog id="ItemChangeHistory">
#     <Adw.ToolbarView>
#       <Adw.HeaderBar slot="top-bar" />
#       <Gtk.ScrolledWindow id="listbox_scrolled" slot="content">
#         <Gtk.Box id="v2_box">
#           <Gtk.Box id="v_box">
#             <Gtk.Box id="create_update_box">
#               <Adw.Bin>
#                 <Gtk.Grid id="card_content">
#                   <Gtk.Image />
#                   <Gtk.Label />
#                   <Gtk.Label />
#                 </Gtk.Grid>
#               </Adw.Bin>
#               <Adw.Bin>
#                 <Gtk.Grid id="card_content">
#                   <Gtk.Image />
#                   <Gtk.Label />
#                   <Gtk.Label />
#                 </Gtk.Grid>
#               </Adw.Bin>
#             </Gtk.Box>
#             <Gtk.ListBox id="listbox">
#               <Gtk.Box slot="header">
#                 <Gtk.Label />
#               </Gtk.Box>
#               <ItemChangeHistoryRow />
#               <Gtk.Label slot="placeholder" />
#             </Gtk.ListBox>
#           </Gtk.Box>
#         </Gtk.Box>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
#   The two cards are Added at and Updated at. The dialog has no action
#   buttons: the header bar's close is the only way out. The listbox's header
#   func groups rows under a relative-date heading, and the scrolled window
#   loads the next week of events when it nears the bottom.
#
# src/Widgets/ItemChangeHistoryRow.vala
#
#   <Gtk.ListBoxRow id="ItemChangeHistoryRow">
#     <Gtk.Revealer id="main_revealer">
#       <Adw.Bin id="card">
#         <Gtk.Grid id="content_box">
#           <Gtk.Image id="object_event_icon" />
#           <Gtk.Box id="detail_box">
#             <Gtk.Box id="header_box">
#               <Gtk.Label id="type_string" />
#               <Gtk.Label id="datetime_string" />
#             </Gtk.Box>
#             <Gtk.Revealer id="chips_revealer">
#               <Gtk.Box id="chips_box">
#                 <Gtk.Label id="old_value_label" />
#                 <Gtk.Label id="arrow_label" />
#                 <Gtk.Label id="new_value_label" />
#               </Gtk.Box>
#             </Gtk.Revealer>
#             <Gtk.Revealer id="expand_button_revealer">
#               <Gtk.Box id="expand_box">
#                 <Gtk.Revealer id="expand_old_revealer">
#                   <Gtk.Box id="expand_old_box">
#                     <Gtk.Label id="expand_old_label" />
#                     <Gtk.Revealer id="expand_old_full_revealer">
#                       <Gtk.Label id="expand_old_label_full" />
#                     </Gtk.Revealer>
#                     <Gtk.Separator />
#                   </Gtk.Box>
#                 </Gtk.Revealer>
#                 <Gtk.Label id="expand_new_label" />
#                 <Gtk.Revealer id="expand_new_full_revealer">
#                   <Gtk.Label id="expand_new_label_full" />
#                 </Gtk.Revealer>
#                 <Gtk.Revealer id="see_more_revealer">
#                   <Gtk.Button id="see_more_button">
#                     <Gtk.Box id="see_more_box">
#                       <Gtk.Label id="see_more_label" />
#                       <Gtk.Image id="see_more_icon" />
#                     </Gtk.Box>
#                   </Gtk.Button>
#                 </Gtk.Revealer>
#               </Gtk.Box>
#             </Gtk.Revealer>
#           </Gtk.Box>
#         </Gtk.Grid>
#       </Adw.Bin>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
#   A row shows one of two bodies, never both: short values (due, priority,
#   pinned, deadline, parent) use the chips_revealer's old → new pair, and long
#   values (content, description, labels) use the expand_button_revealer's
#   two-line old/new blocks with See more / See less. Checked, project and
#   section changes are a sentence in the header alone.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   timeline-9
# reui    @reui/timeline
# shadcn  dialog  card  badge  collapsible  separator  scroll-area  pagination
# note    Added-at / Updated-at are two card tiles above the feed; a row is a timeline entry
#         whose chips body is an old → new badge pair and whose long body is a collapsible with
#         See more / See less. Week-at-a-time scroll loading becomes pagination.
