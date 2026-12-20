# frozen_string_literal: true

# /_apps/tasks/labels/[labelId]/edit — Edit Label [modal]
#
# Planify: src/Dialogs/Label.vala
#
# Renaming and recolouring a label that already exists: the `Label (Objects.Label)` constructor
# takes the label from the URL, so the name entry opens prefilled with its name and the colour
# grid with its colour, and the submit button reads "Update Label" and is sensitive from the
# start — submitting writes name and colour back to the store, or for a Todoist label sends the
# update first and restores the old name and colour if the request fails.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Label.vala
#
#   <Adw.Dialog>
#     <Adw.ToolbarView>
#       <Adw.HeaderBar />
#       <Adw.Clamp slot="content">
#         <Gtk.Box>
#           <Adw.PreferencesGroup>
#             <Adw.EntryRow id="name_entry" />
#           </Adw.PreferencesGroup>
#           <Gtk.Grid>
#             <ColorPickerRow id="color_picker_row" />
#           </Gtk.Grid>
#           <LoadingButton id="submit_button" />
#         </Gtk.Box>
#       </Adw.Clamp>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# src/Widgets/ColorPickerRow.vala
#
#   <Adw.Bin>
#     <Gtk.FlowBox>
#       <Gtk.CheckButton />
#     </Gtk.FlowBox>
#   </Adw.Bin>
#
#
# ── ReUI ────────────────────────────────────────────────────
#
# block   data-grid-editing-1
# reui    @reui/color-picker
# shadcn  dialog  field  input  popover  button  spinner
# note    same form as labels/new through the Label(Objects.Label) constructor: name and colour
#         prefilled from the label, submit reads "Update Label" and is enabled from the start;
#         patches labels/[labelId].
