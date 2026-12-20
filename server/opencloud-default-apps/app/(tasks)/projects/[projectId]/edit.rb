# frozen_string_literal: true

# /_apps/tasks/projects/[projectId]/edit — Edit Project [modal]
#
# Planify: src/Dialogs/Project.vala
#
# The edit half of the same dialog: the `Project (Objects.Project)` constructor passes an existing
# project, so the title is "Edit Project" and every field arrives prefilled (name, description,
# emoji or progress colour, markdown override), `backend_picker` is false so the Source row stays
# collapsed and the sources page is unreachable — a project cannot be moved between accounts — while
# `is_creating` being false is what reveals the Settings group and hides the Deck toggle, and the
# submit button reads "Update Project" and writes back locally or through Todoist / CalDAV / Deck
# before closing.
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
# note    Same dialog as projects/new, every field prefilled from the project. The Source row is
#         collapsed and new/source unreachable; the Settings group (markdown `select`) is shown instead,
#         and submit reads "Update Project" and PATCHes this route.
