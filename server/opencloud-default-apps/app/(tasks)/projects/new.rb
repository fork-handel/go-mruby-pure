# frozen_string_literal: true

# /_apps/tasks/projects/new — New Project [modal]
#
# Planify: src/Dialogs/Project.vala (Project.new)
#
# The create half of Planify's one project dialog: the `Project.new (source_id, backend_picker,
# parent_id)` constructor hands it a blank project with colour "blue" and emoji "🚀️", so nothing is
# prefilled, the title is either "New Project" or "<parent> → New Project" depending on `parent_id`,
# the Source row is revealed only when `backend_picker` is set (the "+" in a sidebar source header
# passes false, because that header already picked the source), the Settings group stays hidden
# because `is_creating` is true, the Deck toggle appears only for a Nextcloud CalDAV source with
# Deck enabled, and the submit button reads "Add Project" and inserts the project locally or through
# Todoist / CalDAV / Deck before navigating to it.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Project.vala
#
#   <Adw.Dialog>
#     <Adw.NavigationView id="navigation_view">
#       <Adw.NavigationPage id="main_page">
#         <Adw.ToolbarView>
#           <Adw.HeaderBar />
#           <Adw.Clamp slot="content">
#             <Gtk.Box id="content_box">
#               <Gtk.Button id="emoji_picker_button">
#                 <Gtk.Stack id="emoji_color_stack">
#                   <CircularProgressBar id="progress_bar" slot="color" />
#                   <Gtk.Label id="emoji_label" slot="emoji" />
#                 </Gtk.Stack>
#                 <Gtk.EmojiChooser id="emoji_chooser" />
#               </Gtk.Button>
#               <Adw.PreferencesGroup id="name_group">
#                 <Adw.EntryRow id="name_entry" />
#                 <Adw.ExpanderRow id="description_row">
#                   <Gtk.Image slot="prefix" />
#                   <Gtk.ScrolledWindow>
#                     <TextView id="description_textview" />
#                   </Gtk.ScrolledWindow>
#                 </Adw.ExpanderRow>
#                 <Adw.ActionRow id="emoji_switch_row">
#                   <Gtk.Image slot="prefix" />
#                   <Gtk.Switch id="emoji_switch" slot="suffix" />
#                 </Adw.ActionRow>
#               </Adw.PreferencesGroup>
#               <Gtk.Revealer id="source_revealer">
#                 <Adw.PreferencesGroup id="source_group">
#                   <Adw.ActionRow id="source_row">
#                     <Gtk.Box slot="suffix">
#                       <Gtk.Label id="source_selected_label" />
#                       <Gtk.Image />
#                     </Gtk.Box>
#                   </Adw.ActionRow>
#                 </Adw.PreferencesGroup>
#               </Gtk.Revealer>
#               <Gtk.Revealer id="deck_type_revealer">
#                 <Adw.PreferencesGroup id="deck_type_group">
#                   <Adw.ActionRow id="deck_type_row">
#                     <Gtk.Switch id="deck_switch" slot="suffix" />
#                   </Adw.ActionRow>
#                 </Adw.PreferencesGroup>
#               </Gtk.Revealer>
#               <Gtk.Revealer id="color_box_revealer">
#                 <Adw.Bin id="color_group">
#                   <ColorPickerRow id="color_picker_row" />
#                 </Adw.Bin>
#               </Gtk.Revealer>
#               <Gtk.Revealer id="settings_revealer">
#                 <Adw.PreferencesGroup id="settings_group">
#                   <ComboWrapRow id="markdown_row" />
#                 </Adw.PreferencesGroup>
#               </Gtk.Revealer>
#               <LoadingButton id="submit_button" />
#             </Gtk.Box>
#           </Adw.Clamp>
#         </Adw.ToolbarView>
#       </Adw.NavigationPage>
#       <Adw.NavigationPage id="sources_page" />
#     </Adw.NavigationView>
#   </Adw.Dialog>
#
# src/Widgets/ColorPickerRow.vala
#
#   <Adw.Bin id="ColorPickerRow">
#     <Gtk.FlowBox id="colors_flowbox">
#       <Gtk.CheckButton />
#     </Gtk.FlowBox>
#   </Adw.Bin>
#
# src/Widgets/ComboWrapRow.vala
#
#   <Adw.PreferencesRow id="ComboWrapRow">
#     <Gtk.Box>
#       <Gtk.Box>
#         <Gtk.Label id="_title_label" />
#         <Gtk.Label id="_subtitle_label" />
#       </Gtk.Box>
#       <Adw.WrapBox id="_wrap_box">
#         <Gtk.Button />
#       </Adw.WrapBox>
#     </Gtk.Box>
#   </Adw.PreferencesRow>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   dialog-9
# reui    @reui/emoji-picker  @reui/color-picker  @reui/frame
# shadcn  dialog  field  input  textarea  switch  select  collapsible  progress  button  spinner
# note    Blank form: emoji 🚀️ / colour blue, no prefill. `collapsible` is the description ExpanderRow,
#         `switch` the emoji toggle and the Deck toggle, `progress` the colour disc. Source row links to
#         new/source only when backend_picker is set; Settings group omitted while creating.
