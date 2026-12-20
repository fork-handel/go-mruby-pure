# frozen_string_literal: true

# /_apps/tasks/items — Create a task; bulk-update a selection [action]
#
# Planify: src/Dialogs/QuickAdd.vala (submit), src/Widgets/MultiSelectToolbar.vala (bulk
# schedule/move/label/priority/complete — the label action applies an added/removed diff, not a label set)
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  -
# note    items/new's submit button posts the create; MultiSelectToolbar's button-group posts the
#         bulk schedule / move / label / priority / complete off the list and board views.

# Create uses PUT in Vikunja and hangs off the project, which is its convention
# and the reverse of most APIs; the gem spells that create_task.
post "/" do
  title = params["title"].to_s.strip

  if title.empty?
    page_errors(title: "Give the task a title")
  else
    client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)
    inbox = client.projects(q: "inbox").first
    created = nil

    unless inbox.nil?
      created = client.project(inbox.id).create_task({title: title})
    end

    if created.nil?
      page_errors(title: "Vikunja did not accept it")
    end
  end

  # Back to the page the dialog sat over, not the referer -- the referer is the
  # modal itself, so redirecting there leaves the dialog open.
  status(303)
  headers("location" => "#{BASE_PATH}/inbox")
  ""
end
