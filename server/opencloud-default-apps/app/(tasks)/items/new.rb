# frozen_string_literal: true

# /_apps/tasks/items/new — Quick Add [modal]
#
# Planify: src/Dialogs/QuickAdd.vala, core/QuickAddCore.vala, quick-add/
#
# Creates one task from a single typed line: the object it was opened for (project, section or parent task) seeds the
# destination, and what is typed in the title field — p1…p4, @, #, ! and a natural-language date — fills the rest in as
# it is parsed.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/QuickAdd.vala
#
#   <Adw.Dialog id="QuickAdd">
#     <QuickAddCore id="quick_add_widget" />
#   </Adw.Dialog>
#
#   The dialog is a bare shell: no header bar and no action buttons of its own.
#   Everything — the title bar, the submit button, the cancel path — belongs to
#   QuickAddCore below, so that is what the port's DialogHeader and DialogFooter
#   are built from.
#
# core/QuickAddCore.vala
#
#   The shared body, the only place it is built, and the same widget the
#   standalone binary uses.
#
#   <Adw.Bin id="container">
#     <Gtk.Overlay id="animation_overlay">
#       <Gtk.Fixed id="animation_container" slot="overlay" />
#       <Gtk.Stack id="main_stack">
#         <Gtk.Box id="main_content" slot="main">
#           <Adw.HeaderBar id="headerbar">
#             <Gtk.Label id="success_label" slot="title" />
#             <Gtk.MenuButton id="info_button" slot="end">
#               <Gtk.Image />
#               <Gtk.Popover slot="popover">
#                 <Gtk.Box id="popover_box">
#                   <Gtk.Box id="title_box">
#                     <Gtk.Label id="title_label" />
#                     <Gtk.Label id="subtitle_label" />
#                   </Gtk.Box>
#                   <MenuSeparator />
#                   <Gtk.Label />
#                 </Gtk.Box>
#               </Gtk.Popover>
#             </Gtk.MenuButton>
#           </Adw.HeaderBar>
#           <Gtk.Box id="quick_add_content">
#             <Gtk.Box id="content_box">
#               <Gtk.Entry id="content_entry">
#                 <LabelQuickPicker id="labels_quick_picker" slot="parent-popover" />
#               </Gtk.Entry>
#               <Gtk.Revealer id="info_revealer">
#                 <Gtk.Image />
#               </Gtk.Revealer>
#             </Gtk.Box>
#             <Gtk.Separator />
#             <Gtk.ScrolledWindow id="description_scrolled">
#               <MarkdownEditor id="description_textview" />
#             </Gtk.ScrolledWindow>
#             <ItemLabels id="item_labels" />
#             <Gtk.Box id="action_box">
#               <Gtk.Box id="dates_box">
#                 <ScheduleButton id="schedule_button" />
#                 <DeadlineButton id="deadline_button_detail" />
#               </Gtk.Box>
#               <Gtk.Box id="action_box_right">
#                 <LabelButton id="label_button" />
#                 <PriorityButton id="priority_button" />
#                 <ReminderButton id="reminder_button" />
#                 <DeadlineButton id="deadline_button" />
#                 <PinButton id="pin_button" />
#               </Gtk.Box>
#             </Gtk.Box>
#           </Gtk.Box>
#           <Gtk.Box id="footer_content">
#             <ProjectPickerButton id="project_picker_button" />
#             <Gtk.Box id="submit_cancel_grid">
#               <Gtk.ToggleButton id="create_more_button" />
#               <LoadingButton id="submit_button" />
#             </Gtk.Box>
#           </Gtk.Box>
#         </Gtk.Box>
#         <Gtk.Box id="warning_box" slot="warning">
#           <Gtk.Image id="warning_image" />
#           <Gtk.Label id="warning_label" />
#         </Gtk.Box>
#         <Gtk.Box id="added_box" slot="added">
#           <Gtk.Image id="added_image" />
#         </Gtk.Box>
#       </Gtk.Stack>
#     </Gtk.Overlay>
#   </Adw.Bin>
#
#   The stack's three pages are the form, the no-projects warning, and the
#   just-added confirmation. headerbar's title is the success label; the footer
#   holds the project destination on the left and Keep adding plus Add Task on
#
# quick-add/MainWindow.vala
#
#   <Adw.ApplicationWindow>
#     <Gtk.WindowHandle slot="content">
#       <QuickAddCore id="quick_add_widget" />
#     </Gtk.WindowHandle>
#   </Adw.ApplicationWindow>
#
#   The standalone binary is the same body in a window instead of a dialog (the
#   window variant swaps the Adw.Bin container above for a Gtk.WindowHandle) and
#   hands the new task's id back over D-Bus. The port has no second entry point,
#   so this route is both.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   dialog-12
# reui    @reui/date-selector  @reui/time-picker  @reui/number-field
# shadcn  dialog  input-group  textarea  combobox  dropdown-menu  badge  toggle  switch  popover
#         button  spinner  empty  sonner
# note    content_entry is an input-group; what it parses (p1…p4, @, #, !, a date) shows as badge
#         chips beside it. Footer is the
#         project combobox, the Keep-adding toggle and submit button + spinner. The stack's
#         warning and added pages are empty states.

# A modal route: the page under it is whichever view you came from, so the
# browser gets a whole rendered background plus this dialog's component and
# props alongside it. `url` is where closing the dialog navigates back to.
get "/" do
  back = request.referer.to_s

  unless back.start_with?(BASE_PATH)
    back = "#{BASE_PATH}/inbox"
  end

  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  # The background is a real render of the inbox, not an empty one: the dialog
  # sits over the list you were looking at.
  inbox = client.projects(q: "inbox").first
  tasks = []

  unless inbox.nil?
    tasks = client.project(inbox.id).tasks(filter: "done = false", sort_by: ["due_date"]).take(50)
  end

  render_modal(
    background:       "inbox",
    background_props: {tasks: tasks.map(&:value)},
    component:        "items/new",
    props:            {},
    url:              back
  )
end

__END__

import { Form, Head, usePage } from "@inertiajs/react"

import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export default function NewTask() {
  const { base } = usePage<{ base: string }>().props

  return (
    <>
      <Head title="Add task" />

      <Form action={`${base}/items`} method="post" className="contents">
        {({ processing, errors }) => (
          <>
            <DialogHeader>
              <DialogTitle>Add task</DialogTitle>
              <DialogDescription>Quick Add, as Planify spells it.</DialogDescription>
            </DialogHeader>

            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="title">Task</FieldLabel>
                <Input id="title" name="title" autoFocus placeholder="Buy oat milk" />
                <FieldError errors={errors.title ? [{ message: errors.title }] : undefined} />
              </Field>
            </FieldGroup>

            <DialogFooter className="gap-2">
              <Button type="submit" disabled={processing}>
                Add task
              </Button>
              <DialogClose render={<Button variant="ghost" type="button" />}>Cancel</DialogClose>
            </DialogFooter>
          </>
        )}
      </Form>
    </>
  )
}
