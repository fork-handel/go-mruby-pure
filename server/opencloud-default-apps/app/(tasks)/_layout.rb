# frozen_string_literal: true

# A layout is evaluated into every route file below it, and this directory is its own
# Sinatra app, so the inertia stack is set up here rather than around the server.
# One process serves every route group, so the base is this directory's rather than the deployment's: app/(tasks) answers under /_apps/tasks. A constant here is this layout's own, because a layout is class_eval'd into each of its group's route files and nothing else.
BASE_PATH = "/_apps/tasks"

# This app's half of opencloud-api-next, which is per app like the base above.
UPSTREAM = "#{ENV.fetch("OPENCLOUD_URL", "https://cloud.kremlin.email")}/_proxy/tasks"

helpers Ratalada::Contrib::Vite::TagHelpers
helpers Ratalada::Contrib::Inertia::Helpers
helpers Opencloud::FramePolicy::Helpers
helpers Opencloud::AppToken::Helpers

# The page shell, rendered once per full page load; every navigation after it is the
# client's, off the page object below.
template :layout do
  <<~ERB
    <!doctype html>
    <html>
      <head>
        <meta charset=utf-8>
        <meta name=viewport content="width=device-width,initial-scale=1">
        <title>tasks</title>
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

# ── Planify's widget tree ──────────────────────────────────────────────────
#
# The app shell every route renders into: a split view with the sidebar on one side
# and the current view on the other. What the content side shows is not decided here —
# MainWindow keeps an Adw.ViewStack of built views and `pane_selected (pane_type, id)`
# swaps the visible child, so each of our routes is one named child of that stack.
#
# src/MainWindow.vala
#
#   <Adw.ApplicationWindow>
#     <Adw.ViewStack id="view_stack">
#       <Adw.OverlaySplitView id="overlay_split_view">
#         <Adw.ToolbarView slot="sidebar">
#           <Adw.HeaderBar id="sidebar_header">
#             <Gtk.Label slot="title" />
#             <Gtk.Button />
#             <Gtk.MenuButton id="settings_button">
#               <Gtk.Popover>
#                 <Gtk.Box>
#                   <MenuItem />
#                   <MenuSeparator />
#                   <MenuItem />
#                   <ProductivityMiniWidget />
#                   <MenuSeparator />
#                   <MenuItem id="archive_item" />
#                   <MenuSeparator id="archive_separator" />
#                   <MenuItem />
#                   <MenuItem />
#                 </Gtk.Box>
#               </Gtk.Popover>
#             </Gtk.MenuButton>
#             <Gtk.Button id="fake_button" />
#           </Adw.HeaderBar>
#           <Sidebar slot="content" />
#         </Adw.ToolbarView>
#         <Adw.ToastOverlay id="toast_overlay" slot="content">
#           <Adw.OverlaySplitView id="views_split_view">
#             <Adw.ViewStack id="views_stack" slot="content" />
#             <ItemSidebarView slot="sidebar" />
#           </Adw.OverlaySplitView>
#         </Adw.ToastOverlay>
#       </Adw.OverlaySplitView>
#       <Adw.ToolbarView id="error_db_page">
#         <Adw.HeaderBar />
#         <Gtk.Box slot="content">
#           <Adw.StatusPage />
#           <Gtk.Button />
#         </Gtk.Box>
#       </Adw.ToolbarView>
#     </Adw.ViewStack>
#   </Adw.ApplicationWindow>
#
# src/Layouts/Sidebar.vala
#
#   <Adw.Bin>
#     <Gtk.Overlay>
#       <ScrolledWindow>
#         <Gtk.Box>
#           <Gtk.Revealer id="filters_revealer">
#             <Gtk.FlowBox>
#               <FilterPaneChild />
#             </Gtk.FlowBox>
#             <Gtk.ListBox>
#               <FilterPaneRow />
#             </Gtk.ListBox>
#           </Gtk.Revealer>
#           <HeaderItem id="favorites_header">
#             <ProjectRow />
#           </HeaderItem>
#           <Gtk.ListBox id="sources_listbox">
#             <SidebarSourceRow />
#           </Gtk.ListBox>
#         </Gtk.Box>
#       </ScrolledWindow>
#       <Gtk.Revealer slot="overlay">
#         <NewVersionPopup />
#       </Gtk.Revealer>
#     </Gtk.Overlay>
#     <Gtk.Popover id="context_menu">
#       <Gtk.Box>
#         <MenuItem />
#         <MenuItem />
#         <MenuSeparator />
#         <MenuItem />
#       </Gtk.Box>
#     </Gtk.Popover>
#   </Adw.Bin>
#
# The FlowBox and the ListBox are the two shapes of the same filter list — the
# `filters-list-view` setting picks one, `views-order-visible` orders and filters it, and
# the eleven children are Inbox, Today, Scheduled, Labels, Pinboard, Completed, Tomorrow,
# Anytime, Repeating, Unlabeled and All Items. `context_menu` is parented to the Bin and
# popped up on right click, not a container child.
#
# src/Layouts/HeaderBar.vala
#
#   <Adw.Bin>
#     <Adw.HeaderBar>
#       <Gtk.Revealer id="title_box_revealer" slot="title">
#         <Gtk.Box>
#           <Gtk.Label id="title_label" />
#           <Gtk.Revealer id="subtitle_revealer">
#             <Gtk.Label id="subtitle_label" />
#           </Gtk.Revealer>
#         </Gtk.Box>
#       </Gtk.Revealer>
#       <Gtk.Button id="sidebar_button" />
#       <Gtk.Revealer id="back_button_revealer">
#         <Gtk.Button id="back_button" />
#       </Gtk.Revealer>
#     </Adw.HeaderBar>
#   </Adw.Bin>
#
# Each view owns one of these and pushes its own buttons into it with `pack_end`, so the
# route views supply the right-hand side of the content header bar.
#
# src/Layouts/FilterPaneRow.vala
#
#   <Gtk.ListBoxRow>
#     <Adw.Bin id="handle_grid">
#       <Gtk.Box>
#         <Gtk.Image />
#         <Gtk.Label />
#         <Gtk.Box>
#           <Gtk.Revealer>
#             <Gtk.Label id="count_label" />
#           </Gtk.Revealer>
#         </Gtk.Box>
#       </Gtk.Box>
#     </Adw.Bin>
#   </Gtk.ListBoxRow>
#
# src/Layouts/FilterPaneChild.vala
#
#   <Gtk.FlowBoxChild>
#     <Gtk.Grid>
#       <Gtk.Image />
#       <Gtk.Revealer>
#         <Gtk.Label id="count_label" />
#       </Gtk.Revealer>
#       <Gtk.Box>
#         <Gtk.Label />
#         <Gtk.Revealer id="indicator_revealer">
#           <Adw.Bin />
#         </Gtk.Revealer>
#       </Gtk.Box>
#     </Gtk.Grid>
#   </Gtk.FlowBoxChild>
#
# src/Layouts/ProjectRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Box>
#         <Gtk.Revealer id="motion_top_revealer">
#           <Gtk.Grid id="motion_top_grid" />
#         </Gtk.Revealer>
#         <Gtk.Box id="main_content">
#           <Adw.Bin id="handle_grid">
#             <Gtk.Box>
#               <IconColorProject />
#               <Gtk.Label id="name_label" />
#               <Gtk.Box>
#                 <Gtk.Stack id="menu_stack">
#                   <Gtk.Label id="due_label" />
#                   <Gtk.Revealer id="count_revealer">
#                     <Gtk.Label id="count_label" />
#                   </Gtk.Revealer>
#                 </Gtk.Stack>
#                 <Gtk.Revealer id="arrow_revealer">
#                   <Gtk.Button id="arrow_button">
#                     <Gtk.Image />
#                   </Gtk.Button>
#                 </Gtk.Revealer>
#               </Gtk.Box>
#               <Gtk.Revealer id="loading_revealer">
#                 <Adw.Spinner />
#               </Gtk.Revealer>
#             </Gtk.Box>
#           </Adw.Bin>
#           <Gtk.Revealer id="listbox_revealer">
#             <Adw.Bin>
#               <Gtk.ListBox id="listbox">
#                 <ProjectRow />
#               </Gtk.ListBox>
#             </Adw.Bin>
#           </Gtk.Revealer>
#           <Gtk.Revealer id="drop_target_end_revealer">
#             <Gtk.Grid id="drop_target_end" />
#           </Gtk.Revealer>
#         </Gtk.Box>
#       </Gtk.Box>
#     </Gtk.Revealer>
#     <Gtk.Popover id="menu_popover">
#       <Gtk.Box>
#         <MenuItem id="favorite_item" />
#         <MenuItem />
#         <MenuItem />
#         <MenuSeparator />
#         <MenuItem />
#         <MenuSeparator />
#         <MenuItem />
#         <MenuItem />
#         <MenuItem />
#         <MenuSeparator />
#         <MenuItem />
#         <MenuItem />
#       </Gtk.Box>
#     </Gtk.Popover>
#   </Gtk.ListBoxRow>
#
# The inner `listbox` is the subproject list, so a row nests rows of its own type, and
# `menu_popover` is built on right click and parented to the row.
#
# src/Layouts/ProjectContainerRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.ListBox>
#         <ProjectRow />
#       </Gtk.ListBox>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
# src/Layouts/SidebarSourceRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <HeaderItem id="group">
#         <SyncButton slot="end" />
#         <Gtk.Button slot="end" />
#         <ProjectRow />
#       </HeaderItem>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
# One row per account (local, Todoist, CalDAV, Nextcloud): the SyncButton only exists for
# the syncing source types, and the plus button opens the new-project dialog for it.
#
# src/Widgets/MagicButton.vala
#
#   <Adw.Bin>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Button />
#     </Gtk.Revealer>
#   </Adw.Bin>
#
# src/Widgets/MultiSelectToolbar.vala
#
#   <Adw.Bin>
#     <Gtk.Box>
#       <Gtk.Label id="size_label" />
#       <ScheduleButton />
#       <Gtk.Button id="move_button" />
#       <LabelButton />
#       <PriorityButton />
#       <Gtk.MenuButton id="menu_button">
#         <Gtk.Popover>
#           <Gtk.Box>
#             <MenuItem id="complete_item" />
#             <MenuItem />
#             <MenuSeparator />
#             <MenuItem id="delete_item" />
#           </Gtk.Box>
#         </Gtk.Popover>
#       </Gtk.MenuButton>
#       <LoadingButton id="done_button" />
#     </Gtk.Box>
#   </Adw.Bin>
#
# MainWindow builds neither of the last two: every content view wraps its own body in a
# Gtk.Overlay with the MagicButton as the overlay and an Adw.ToolbarView whose bottom bar
# is the MultiSelectToolbar (src/Views/Project/Project.vala), which is why they read as
# shell chrome even though each view owns an instance.
#
# src/Widgets/FilterFlowBox.vala
#
#   <Adw.Bin>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.FlowBox>
#         <FilterFlowBoxChild />
#       </Gtk.FlowBox>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
# src/Widgets/FilterFlowBoxChild.vala
#
#   <Gtk.FlowBoxChild>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Grid>
#         <Gtk.Image />
#         <Gtk.Label id="title_label" />
#         <Gtk.Label id="value_label" />
#         <Gtk.Revealer>
#           <Gtk.Button />
#         </Gtk.Revealer>
#       </Gtk.Grid>
#     </Gtk.Revealer>
#   </Gtk.FlowBoxChild>
#
# The row of removable filter chips a view shows above its task list, one chip per active
# filter with its own close button.
#
# src/Widgets/SyncButton.vala
#
#   <Adw.Bin>
#     <Gtk.Revealer id="main_revealer">
#       <Gtk.Stack id="stack">
#         <Gtk.Button id="sync_button" />
#         <Gtk.Button />
#       </Gtk.Stack>
#     </Gtk.Revealer>
#   </Adw.Bin>
#
# src/Widgets/NewVersionPopup.vala
#
#   <Adw.Bin>
#     <Adw.Bin>
#       <Gtk.Box>
#         <Gtk.Grid>
#           <Gtk.Image id="star_icon" />
#           <Gtk.Label />
#           <Gtk.Label id="version_label" />
#         </Gtk.Grid>
#         <Gtk.Label id="description_label" />
#         <Gtk.Button />
#         <Gtk.Button />
#       </Gtk.Box>
#     </Adw.Bin>
#   </Adw.Bin>
#
# src/Widgets/ProductivityMiniWidget.vala
#
#   <Gtk.Button>
#     <Gtk.Box>
#       <Gtk.Box>
#         <Gtk.Label id="title_label" />
#         <Gtk.Label id="subtitle_label" />
#       </Gtk.Box>
#       <CircularProgressBar id="progress_circle" />
#     </Gtk.Box>
#   </Gtk.Button>
#
# It swaps places with the "Summary & Productivity" menu item in the app menu: the item
# shows when no daily goal is set, this widget when one is.
#
# src/Widgets/ScrolledWindow.vala
#
#   <Adw.Bin>
#     <Gtk.ScrolledWindow />
#   </Adw.Bin>
#

#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   app-shell-18  app-shell-14
# reui    @reui/tree  @reui/sortable  @reui/frame
# shadcn  sidebar  resizable  sheet  scroll-area  breadcrumb  button-group  input-group
#         button  badge  dropdown-menu  context-menu  dialog  sonner
# note    app-shell-18 is the shell proper (floating sidebar, task lists, count badges, colour
#         tags); its AI-panel slot holds ItemSidebarView instead. app-shell-14 supplies the
#         per-view chrome slots: headerbar, multiselect bottom bar, magic button in the overlay.

# The sidebar builds its links off BASE_PATH and marks the active row by path,
# and ModalHost reads `modal`; all three are shared rather than passed per page.
# Inertia.share registers globally and one process now serves every group, so
# a block that is not this app's returns nothing rather than reaching for
# helpers the app being served does not have.
Inertia.share do
  next {} unless request.path.start_with?(BASE_PATH)

  {
    base: BASE_PATH,
    url:  request.path.delete_prefix(BASE_PATH)
  }
end

# Vikunja, through the async-vikunja gem. In development VIKUNJA_API is the
# loopback port the vikunja.local vhost proxies and VIKUNJA_TOKEN is a tk_ API
# token; in production opencloud-api-next's /_proxy/tasks IS vikunja's /api and
# mints the per-user token itself.
VIKUNJA_TOKEN = ENV["VIKUNJA_TOKEN"].to_s

# Client.open without a block hands back the resource rather than closing it, so this is one connection pool for the process; `authenticated` is a cheap `with(headers:)` a route puts on top.
VIKUNJA_URL = VIKUNJA_TOKEN.empty? ? "#{UPSTREAM}/v2/" : ENV.fetch("VIKUNJA_API", "http://127.0.0.1:3456/api/v2/")

VIKUNJA = Async::Vikunja::Client.open(VIKUNJA_URL)

error Async::REST::ResponseError do
  upstream = env["sinatra.error"].response

  Console.error(self, "vikunja refused",
    path: request.path,
    status: upstream.status,
    version: upstream.version,
    headers: upstream.headers.to_h,
    body: env["sinatra.error"].message)

  500
end

__END__

export { AppShell as default } from "@/components/tasks/app-shell"
