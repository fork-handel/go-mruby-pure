# frozen_string_literal: true

# /_apps/tasks/pickers/labels — Labels [modal]
#
# Planify: src/Dialogs/LabelPicker.vala, core/Widgets/LabelPicker, core/Widgets/ItemLabels.vala,
# core/Widgets/ItemLabelChild.vala
#
# Checks labels on and off against a list the caller seeds, and hands back the whole
# picked set on `labels_changed`; what it shows is decided by `LabelPickerType` plus
# which seeder the caller used — `add_labels (source)` scopes the list to one
# account's labels, `add_labels_list (labels)` passes an explicit list (every label in
# the store, for the cross-account filter views), and the "Hide unused labels" toggle
# (persisted as `label-picker-hide-unused`) hides labels no task carries.
# `LabelPickerType.FILTER_ONLY` is the default: search only, placeholder "Your list of
# filters will show up here", and no way to make a label. `FILTER_AND_CREATE` turns the
# entry into "Search or Create" and turns the empty placeholder into "Create '<text>' —
# Press Enter to create and assign it", so a label can be created and applied in one
# keystroke; it is also what the embedded popover always uses.
# Call sites, all presenting over `main_window`, so each is the background page:
# FILTER_ONLY, used to filter a view by label — src/Views/Today.vala (today),
# src/Views/Scheduled/Scheduled.vala (scheduled), src/Views/Project/Project.vala
# (projects/[projectId], seeded `add_labels (project.source)`), and
# src/Layouts/ItemSortFilter.vala (the sort/filter popover shared by every list and
# board view). FILTER_AND_CREATE with `button_text = "Apply"`, used to set a task's
# labels — src/Layouts/ItemRow.vala and src/Layouts/ItemBoard.vala, from a row's
# "Labels" context-menu item, over whichever list or board view the row is in.
# Two embedded shells exist for the same picker and are NOT this dialog: the
# LabelPicker Gtk.Popover that LabelButton hangs off (item detail / ItemSidebarView,
# ItemRow's label button, MultiSelectToolbar, QuickAddCore), and LabelQuickPicker, the
# bare popover QuickAddCore raises inline when "@" is typed in the task name.
# ItemLabels / ItemLabelChild are the read-only chips that show the result on a row.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/LabelPicker.vala
#
#   <Adw.Dialog>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top" />
#       <LabelsPickerCore slot="content" />
#       <LoadingButton slot="bottom" />
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# core/Widgets/LabelPicker/LabelsPickerCore.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView slot="child">
#       <Gtk.Revealer id="search_entry_revealer" slot="top">
#         <Gtk.Box>
#           <Gtk.SearchEntry id="search_entry" />
#           <Gtk.ToggleButton id="filter_button" />
#         </Gtk.Box>
#       </Gtk.Revealer>
#       <Gtk.ScrolledWindow slot="content">
#         <Adw.Bin>
#           <Gtk.ListBox id="listbox">
#             <LabelRow />
#             <Gtk.Box slot="placeholder">
#               <Gtk.Revealer id="add_tag_revealer">
#                 <Gtk.Image id="placeholder_icon" />
#               </Gtk.Revealer>
#               <Gtk.Label id="placeholder_title_label" />
#               <Gtk.Label id="placeholder_message_label" />
#               <Gtk.Revealer id="spinner_revealer">
#                 <Adw.Spinner />
#               </Gtk.Revealer>
#             </Gtk.Box>
#           </Gtk.ListBox>
#         </Adw.Bin>
#       </Gtk.ScrolledWindow>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
# core/Widgets/LabelPicker/LabelRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Box id="content_box">
#       <Gtk.CheckButton id="checked_button" />
#       <Gtk.Grid id="color_grid" />
#       <Gtk.Label id="name_label" />
#       <Gtk.Revealer id="loading_revealer">
#         <Adw.Spinner />
#       </Gtk.Revealer>
#     </Gtk.Box>
#   </Gtk.ListBoxRow>
#
# core/Widgets/LabelPicker/LabelPicker.vala
#
#   <Gtk.Popover>
#     <LabelsPickerCore />
#   </Gtk.Popover>
#
# core/Widgets/LabelPicker/LabelQuickPicker.vala
#
#   <Gtk.Popover>
#     <Gtk.ScrolledWindow id="listbox_scrolled">
#       <Adw.Bin>
#         <Gtk.ListBox id="listbox">
#           <LabelRow />
#           <LabelRow id="create_label_row" />
#         </Gtk.ListBox>
#       </Adw.Bin>
#     </Gtk.ScrolledWindow>
#   </Gtk.Popover>
#
# core/Widgets/LabelPicker/LabelButton.vala
#
#   <Adw.Bin>                                    # LabelButton ()
#     <Gtk.MenuButton id="button">
#       <LabelPicker slot="popover" />
#     </Gtk.MenuButton>
#   </Adw.Bin>
#
#   <Adw.Bin>                                    # LabelButton.for_board ()
#     <Gtk.MenuButton id="button">
#       <LabelPicker slot="popover" />
#       <Gtk.Grid>
#         <Gtk.Image />
#         <Gtk.Label />
#         <Gtk.Label id="labels_label" />
#       </Gtk.Grid>
#     </Gtk.MenuButton>
#   </Adw.Bin>
#
# core/Widgets/ItemLabels.vala
#
#   <Adw.Bin>
#     <Gtk.Revealer id="main_revealer">
#       <Adw.WrapBox id="box_layout">
#         <ItemLabelChild />
#       </Adw.WrapBox>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
# core/Widgets/ItemLabelChild.vala
#
#   <Adw.Bin>
#     <Gtk.Revealer id="main_revealer">
#       <Adw.Bin>
#         <Gtk.Label id="name_label" />
#       </Adw.Bin>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  dialog  command  checkbox  badge  toggle  button  empty
# note    FILTER_ONLY: search + checkbox rows + empty placeholder. FILTER_AND_CREATE: the same
#         list with a create-from-search row in command's empty slot and an Apply button.
#         `toggle` is the persisted Hide unused labels button.
