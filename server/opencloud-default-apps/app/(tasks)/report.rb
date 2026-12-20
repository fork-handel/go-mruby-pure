# frozen_string_literal: true

# /_apps/tasks/report — Summary & Productivity [modal]
#
# Planify: src/Dialogs/ProductivityReport/ProductivityReport.vala, src/Dialogs/ProductivityReport/SummarySection.vala,
# src/Dialogs/ProductivityReport/ProductivitySection.vala, src/Dialogs/ProductivityReport/HeatMap.vala,
# src/Dialogs/ProductivityReport/StatCard.vala, src/Services/ProductivityService.vala
#
# Counts over every non-archived item (total, pending, completed, overdue, and completed
# over total as a progress bar) above a productivity half whose shape is decided by
# whether goals are set at all: no goals and it shows a Set Up Goals prompt, goals and it
# shows an eight-week completion heat map, daily and weekly progress, and a motivational
# line chosen from the ratio of completed to goal.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/ProductivityReport/ProductivityReport.vala
#
#   <Adw.Dialog>
#     <Gtk.Overlay slot="child">
#       <Adw.NavigationView id="navigation_view" slot="child">
#
#         main page
#           <Adw.NavigationPage>
#             <Adw.ToolbarView>
#               <Adw.HeaderBar />
#               <Gtk.ScrolledWindow slot="content">
#                 <Gtk.Box slot="child">
#                   <SummarySection />
#                   <ProductivitySection />
#                 </Gtk.Box>
#               </Gtk.ScrolledWindow>
#             </Adw.ToolbarView>
#           </Adw.NavigationPage>
#
#         summary detail page, pushed by See More
#           <Adw.NavigationPage>
#             <Adw.ToolbarView>
#               <Adw.HeaderBar />
#               <Adw.StatusPage slot="content" />
#             </Adw.ToolbarView>
#           </Adw.NavigationPage>
#
#         productivity detail page, pushed by See More
#           <Adw.NavigationPage>
#             <Adw.ToolbarView>
#               <Adw.HeaderBar />
#               <Adw.StatusPage slot="content" />
#             </Adw.ToolbarView>
#           </Adw.NavigationPage>
#
#       </Adw.NavigationView>
#       <Adw.Bin id="dimming_widget" slot="overlay" />
#       <Gtk.Revealer id="goals_revealer" slot="overlay">
#         <Adw.Bin slot="child">
#           <Gtk.Box slot="child">
#             <Adw.PreferencesGroup>
#               <Adw.SwitchRow />
#             </Adw.PreferencesGroup>
#             <Adw.PreferencesGroup>
#               <Adw.SpinRow />
#               <Adw.SpinRow />
#             </Adw.PreferencesGroup>
#             <Gtk.Button />
#           </Gtk.Box>
#         </Adw.Bin>
#       </Gtk.Revealer>
#     </Gtk.Overlay>
#   </Adw.Dialog>
#
# src/Dialogs/ProductivityReport/SummarySection.vala
#
#   <Adw.Bin>
#     <Gtk.Box slot="child">
#       <Gtk.Box>
#         <Gtk.Label />
#         <Gtk.Button />
#       </Gtk.Box>
#       <Gtk.Grid>
#         <StatCard id="total_card" />
#         <StatCard id="pending_card" />
#         <StatCard id="completed_card" />
#         <StatCard id="overdue_card" />
#       </Gtk.Grid>
#       <Adw.Bin>
#         <Gtk.Box slot="child">
#           <Gtk.Box>
#             <Gtk.Label />
#             <Gtk.Label id="progress_value_label" />
#           </Gtk.Box>
#           <Gtk.LevelBar id="progress_bar" />
#         </Gtk.Box>
#       </Adw.Bin>
#     </Gtk.Box>
#   </Adw.Bin>
#
# src/Dialogs/ProductivityReport/ProductivitySection.vala
#
#   <Adw.Bin>
#     <Gtk.Box slot="child">
#       <Gtk.Box>
#         <Gtk.Label />
#         <Gtk.Revealer id="see_more_revealer">
#           <Gtk.Button slot="child" />
#         </Gtk.Revealer>
#       </Gtk.Box>
#       <Gtk.Stack id="content_stack">
#
#         setup
#           <Adw.Bin>
#             <Gtk.Box slot="child">
#               <Gtk.Label />
#               <Gtk.Button />
#             </Gtk.Box>
#           </Adw.Bin>
#
#         stats
#           <Gtk.Box>
#             <HeatMap />
#             <Gtk.Label />
#             <Adw.Bin>
#               <Gtk.Box slot="child">
#                 <Gtk.Box>
#                   <Gtk.Box>
#                     <Gtk.Label />
#                     <Gtk.Label id="goal_value_label" />
#                   </Gtk.Box>
#                   <Gtk.LevelBar id="goal_bar" />
#                 </Gtk.Box>
#                 <Gtk.Box>
#                   <Gtk.Box>
#                     <Gtk.Label />
#                     <Gtk.Label id="weekly_value_label" />
#                   </Gtk.Box>
#                   <Gtk.LevelBar id="weekly_bar" />
#                 </Gtk.Box>
#               </Gtk.Box>
#             </Adw.Bin>
#             <Gtk.Revealer id="motivation_revealer">
#               <Adw.Bin slot="child">
#                 <Gtk.Box slot="child">
#                   <Gtk.Label id="motivation_label" />
#                 </Gtk.Box>
#               </Adw.Bin>
#             </Gtk.Revealer>
#             <Gtk.Button />
#           </Gtk.Box>
#
#       </Gtk.Stack>
#     </Gtk.Box>
#   </Adw.Bin>
#
# src/Dialogs/ProductivityReport/HeatMap.vala
#
#   <Adw.Bin>
#     <Gtk.Box slot="child">
#       <Gtk.Label />
#       <Gtk.Box>
#         <Gtk.Grid>
#           <Gtk.Label />
#         </Gtk.Grid>
#         <Gtk.Grid id="grid">
#           <Adw.Bin />
#         </Gtk.Grid>
#       </Gtk.Box>
#     </Gtk.Box>
#   </Adw.Bin>
#
# src/Dialogs/ProductivityReport/StatCard.vala, src/Services/ProductivityService.vala
#
#   <Adw.Bin>
#     <Gtk.Box slot="child">
#       <Gtk.Label />
#       <Gtk.Label />
#     </Gtk.Box>
#   </Adw.Bin>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   stats-9  stats-1
# reui    @reui/frame  @reui/number-field
# shadcn  dialog  progress  separator  button  switch  field  item  scroll-area  tooltip
# note    stats-1 is the four StatCards, stats-9 the Tasks Done bar and bucket split; the goals
#         overlay is settings-3 rows. HeatMap has no analogue — CSS grid of 8x7 + `tooltip`.
