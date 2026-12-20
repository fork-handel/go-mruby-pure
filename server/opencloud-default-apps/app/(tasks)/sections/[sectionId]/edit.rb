# frozen_string_literal: true

# /_apps/tasks/sections/[sectionId]/edit — Edit Section [modal]
#
# Planify: src/Dialogs/Section.vala
#
# Renaming, re-colouring and re-describing an existing section: the Section
# (Objects.Section) constructor is handed the section itself, so the entries open
# prefilled from section.name and section.description and the colour grid opens on
# section.color, and submitting updates the section in place on its project's backend
# (local, Todoist, CalDAV or a Deck stack), restoring the old values if the remote
# call fails.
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
# note    same dialog as projects/[projectId]/sections/new; here the fields open prefilled from
#         the section and the colour grid on section.color, and submit PUTs in place.
