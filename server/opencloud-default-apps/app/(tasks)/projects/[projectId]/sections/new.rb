# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/sections/new — New Section [modal]
#
# Planify: src/Dialogs/Section.vala (Section.new)
#
# Adding a section to a project: the Section.new constructor builds an empty
# Objects.Section carrying only the project id and the default colour "blue", so the
# name and description start empty, the colour grid starts on blue, and submitting
# creates the section on whichever backend the parent project belongs to (local,
# Todoist, CalDAV or a Deck stack).
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Section.vala
#
#   <Adw.Dialog>
#     <Adw.ToolbarView slot="child">
#       <Adw.HeaderBar slot="top-bar" />
#       <Adw.Clamp slot="content">
#         <Gtk.Box slot="child">
#           <Adw.PreferencesGroup>
#             <Adw.EntryRow id="name_entry" />
#           </Adw.PreferencesGroup>
#           <Adw.Bin>
#             <ColorPickerRow id="color_picker_row" slot="child" />
#           </Adw.Bin>
#           <Adw.PreferencesGroup>
#             <Adw.EntryRow id="description_entry" />
#           </Adw.PreferencesGroup>
#           <LoadingButton id="submit_button" />
#         </Gtk.Box>
#       </Adw.Clamp>
#     </Adw.ToolbarView>
#   </Adw.Dialog>
#
# src/Widgets/ColorPickerRow.vala
#
#   <ColorPickerRow>
#     <Gtk.FlowBox slot="child">
#       <Gtk.CheckButton />
#     </Gtk.FlowBox>
#   </ColorPickerRow>
#
#
# ── ReUI ───────────────────────────────────────────────────────────────────
#
# block   dialog-9
# reui    @reui/color-picker
# shadcn  dialog  field  input  textarea  button  spinner
# note    same dialog as sections/[sectionId]/edit; here the fields start empty and the colour
#         grid on blue, and submit POSTs a new section to this project.
