# frozen_string_literal: true

# /_apps/tasks/labels/new — New Label [modal]
#
# Planify: src/Dialogs/Label.vala (Label.new)
#
# Creating a label on one source: the `Label.new (source)` constructor builds a blank label
# whose colour is preset to blue and whose id is still empty, so the name entry opens empty,
# the colour grid opens on blue, and the submit button reads "Add Label" and stays insensitive
# until the typed name is non-empty and not already taken by another label on that source —
# submitting inserts it into the store, or sends it to Todoist first when the source is Todoist.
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
# note    the block's inline add form, lifted into the modal: Label.new(source), so the name
#         input opens empty and the swatch grid on blue. Submit reads "Add Label" and stays
#         disabled until the name is non-empty and unused on that source; posts labels.
