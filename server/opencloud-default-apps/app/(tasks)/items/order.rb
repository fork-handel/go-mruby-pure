# frozen_string_literal: true

# /_apps/tasks/items/order — Reorder tasks [action]
#
# Planify: src/Layouts/ItemRow.vala, src/Widgets/ReorderChild.vala (drag-end rewrites child_order across the list)
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  -
# note    The drag commit from the list view's @reui/sortable rows and the board's kanban
#         onValueCommit; it rewrites child_order and has no UI of its own.

# Vikunja orders by a float `position` per view, so a drop is a reposition of the
# one task that moved rather than a rewrite of the list: the client says which
# task landed between which two, and the new position is the midpoint. The gaps
# are wide (4, 8, 16, 32) so midpoints stay distinct for a long time.
post "/" do
  view = params["view"].to_s
  moved = params["id"].to_s

  if view.empty? || moved.empty?
    halt(400, "order: need a view and a task\n")
  end

  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  # Reparenting first, because it is a relation rather than a field: a subtask
  # is a `subtask` relation from the parent, and the way back up is
  # `parenttask`. The old link has to go or the task has two parents.
  parent = params["parent"].to_s
  from = params["from"].to_s

  if from != parent
    unless from.empty?
      client.task(from).remove_relation("subtask", moved)
    end

    unless parent.empty?
      client.task(parent).add_relation({other_task_id: moved.to_i, relation_kind: "subtask"})
    end
  end

  # `position` is per VIEW and is only populated on a task listed through one.
  # Fetching a task by id answers 0.0 for it, so the neighbours' positions have
  # to be read from the view's own listing or every midpoint computes to zero.
  task = client.task(moved)
  rows = client.project(task.project_id).view(view).tasks(sort_by: ["position"]).take(50)
  positions = rows.to_h{|row| [row.id.to_s, row.position.to_f]}

  after = positions[params["after"].to_s]
  before = positions[params["before"].to_s]

  if after && before
    position = (after + before) / 2
  elsif before
    position = before / 2
  elsif after
    position = after + 65_536
  else
    position = 1.0
  end

  # task_id is required in the body as well as the path; without it the call is
  # accepted and does nothing.
  client.task(moved).reposition({task_id: moved.to_i, project_view_id: view.to_i, position: position})

  status(303)
  headers("location" => request.referer || "#{BASE_PATH}/inbox")
  ""
end
