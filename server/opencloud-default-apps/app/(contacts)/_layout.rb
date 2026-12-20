# frozen_string_literal: true

# /_apps/contacts — Contacts
#
# Contacts: data/ui/contacts-main-window.blp, src/contacts-main-window.vala, src/contacts-ui-state.vala
#
# The shell: the navigation split view, both header bars, the search entry, the selection
# actions bar, the toast overlay every Operation reports through, and the modal host.
# ── gnome-contacts' widget tree ────────────────────────────────────────────
#
# COMPONENT NAMES ONLY, extracted from the sources named below -- properties,
# bindings, styles and handlers are dropped. This is the STRUCTURE to rebuild,
# not a prescription: an Adw.ActionRow is a GTK list row, and what it becomes
# in shadcn/reui is the next decision, not one this records.
#
# Adw.* is libadwaita, which is where the patterns live (PreferencesPage ->
# PreferencesGroup -> ActionRow is GNOME's settings idiom). Gtk.* is plain
# GTK. A bare <Name> with no prefix is one of gnome-contacts' own widgets, and
# gets its own tree below if this view is where it is built.
#
# data/ui/contacts-main-window.blp
#
#   <Adw.ApplicationWindow id="ContactsMainWindow">
#     <Adw.ToastOverlay id="toast_overlay">
#       <Adw.NavigationSplitView id="content_box">
#         <Adw.NavigationPage slot="sidebar" id="list_pane_page">
#           <Adw.ToolbarView slot="child">
#             <Adw.HeaderBar slot="top" id="left_header">
#               <Gtk.Button slot="start" id="add_button" />
#               <Gtk.MenuButton slot="end" id="primary_menu_button" />
#               <Gtk.Button slot="end" id="selection_button" />
#               <Gtk.Button slot="end" id="select_cancel_button" />
#             </Adw.HeaderBar>
#             <Adw.Bin slot="top">
#               <Gtk.SearchEntry slot="child" id="filter_entry" />
#             </Adw.Bin>
#             <Gtk.Stack id="list_pane_stack">
#               <Adw.Spinner />
#               <Gtk.Box id="list_pane">
#                 <Adw.Bin id="contacts_list_container" />
#               </Gtk.Box>
#             </Gtk.Stack>
#             <Gtk.Revealer slot="bottom" id="actions_bar">
#               <Gtk.Box slot="child">
#                 <Gtk.Box>
#                   <Gtk.Button id="export_button" />
#                   <Gtk.Button id="link_button" />
#                 </Gtk.Box>
#                 <Gtk.Box>
#                   <Gtk.Button id="delete_button" />
#                 </Gtk.Box>
#               </Gtk.Box>
#             </Gtk.Revealer>
#           </Adw.ToolbarView>
#         </Adw.NavigationPage>
#         <Adw.NavigationPage slot="content" id="contact_pane_page">
#           <Adw.ToolbarView slot="child">
#             <Adw.HeaderBar slot="top" id="right_header">
#               <Gtk.Button id="cancel_button" />
#               <Gtk.Box slot="end" id="contact_sheet_buttons">
#                 <Gtk.Button id="edit_contact_button" />
#                 <Gtk.MenuButton slot="end" id="contact_hamburger_menu_button" />
#               </Gtk.Box>
#               <Gtk.Button slot="end" id="done_button" />
#             </Adw.HeaderBar>
#             <Adw.ToolbarView id="contact_pane_toolbar" />
#           </Adw.ToolbarView>
#         </Adw.NavigationPage>
#       </Adw.NavigationSplitView>
#     </Adw.ToastOverlay>
#     <Adw.Breakpoint />
#   </Adw.ApplicationWindow>
#
# The same file carries the two menu models the header bars hang off. An item
# is only its action here, since that is the part that becomes a route.
#
#   <menu id="primary_menu_popover">
#     <section>
#       <item action="win.sort-on" target="firstname" />
#       <item action="win.sort-on" target="surname" />
#     </section>
#     <section>
#       <item action="app.import" />
#       <item action="app.export-all" />
#     </section>
#     <section>
#       <item action="app.show-preferences" />
#       <item action="app.shortcuts" />
#       <item action="app.help" />
#       <item action="app.about" />
#     </section>
#   </menu>
#
#   <menu id="contact_hamburger_menu_popover">
#     <section>
#       <item action="win.mark-favorite" />
#       <item action="win.unmark-favorite" />
#       <item action="win.show-contact-qr-code" />
#       <item action="win.export-selected-contact" />
#     </section>
#     <section>
#       <item action="win.delete-contact" />
#     </section>
#   </menu>
#
# src/contacts-main-window.vala — construct, not Blueprint: the two empty
# slots above are filled in create_list_pane() and create_contact_pane(), in
# that order, after the template is built.
#
#   <Adw.Bin id="contacts_list_container">
#     <ContactList />                        <!-- set_child, see index.rb -->
#   </Adw.Bin>
#
#   <Adw.ToolbarView id="contact_pane_toolbar">
#     <ContactPane slot="content" />          <!-- set_content -->
#   </Adw.ToolbarView>
#
# src/contacts-contact-pane.vala — add_suggestion() reaches up to its parent
# toolbar view and calls add_bottom_bar, so the suggestion grid is a bottom
# bar of the layout's inner toolbar view, not a child of the pane's stack.
#
#   <Adw.ToolbarView id="contact_pane_toolbar">
#     <LinkSuggestionGrid slot="bottom" />
#   </Adw.ToolbarView>
#
# src/contacts-main-window.vala — add_toast_for_operation() is the only writer
# of the toast overlay above; every Operation reports through it.
#
#   <Adw.ToastOverlay id="toast_overlay">
#     <Adw.Toast />
#   </Adw.ToastOverlay>

require_relative "../../lib/carddav"
require_relative "../../lib/opencloud/dav_identity"

# A layout is evaluated into every route file below it, and this directory is
# its own Sinatra app, so the inertia stack is set up here rather than around
# the server. Same reasoning as app/(tasks)/_layout.rb throughout.
# One process serves every route group, so the base is this directory's rather than the deployment's: app/(contacts) answers under /_apps/contacts. A constant here is this layout's own, because a layout is class_eval'd into each of its group's route files and nothing else.
BASE_PATH = "/_apps/contacts"

# Client.open without a block hands back the resource rather than closing it, so this is one connection pool for the process; ENDPOINT already reads CARDDAV_URL.
CARDDAV = CardDAV::Client.open

helpers Ratalada::Contrib::Vite::TagHelpers
helpers Ratalada::Contrib::Inertia::Helpers
helpers ::Opencloud::DavIdentity
helpers Opencloud::AppToken::Helpers
helpers Opencloud::FramePolicy::Helpers

template :layout do
  <<~ERB
    <!doctype html>
    <html>
      <head>
        <meta charset=utf-8>
        <meta name=viewport content="width=device-width,initial-scale=1">
        <title>contacts</title>
        <%= vite_client_tag %>
        <%= vite_react_refresh_tag %>
        <%= vite_javascript_tag "application.tsx" %>
      </head>
      <body>
        <script data-page="app" type="application/json"><%= JSON.generate(@page).gsub("/", "\\\\/") %></script>
        <div id="app" data-access-token="<%= Rack::Utils.escape_html(opencloud_app_token) %>" data-access-token-ttl="<%= opencloud_app_token_expires_at %>" data-frame-ancestors="<%= Rack::Utils.escape_html(opencloud_frame_ancestors) %>"></div>
      </body>
    </html>
  ERB
end

# The list pane is shell -- it is beside every view, as the split view's
# sidebar -- so it is shared rather than rendered by each page, and one REPORT
# per request fills it.
# Inertia.share registers globally and one process now serves every group, so
# a block that is not this app's returns nothing rather than reaching for
# helpers the app being served does not have.
Inertia.share do
  next {} unless request.path.start_with?(BASE_PATH)

  user = dav_user
  needle = params["q"].to_s.strip.downcase

  # Folks' query fields, minus the two kinds of address this app does not store.
  cards = CARDDAV.authenticated(user, dav_password(user)).address_book(user).cards.select do |card|
    needle.empty? || [
      card.full_name, card.nicknames.join(" "),
      card.email_addresses.map{|email| email[:value]}.join(" "),
      card.phone_numbers.map{|phone| phone[:value]}.join(" "),
      card.postal_addresses.map{|address| address.values.join(" ")}.join(" ")
    ].join(" ").downcase.include?(needle)
  end

  {
    base: BASE_PATH,
    url: request.path.delete_prefix(BASE_PATH),
    query: params["q"].to_s,
    # No photos: a list of them would be megabytes of base64.
    cards: cards.map{|card| card.to_h(avatar: false)}
  }
end

__END__

export { AppShell as default } from "@/components/contacts/app-shell"
