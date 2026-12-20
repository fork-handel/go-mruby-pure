# frozen_string_literal: true

# /_apps/tasks/items/delete — Delete the selected tasks [modal]
#
# Planify: src/Widgets/MultiSelectToolbar.vala (bulk delete AlertDialog)
#
# Confirms deleting the multi-select selection: the number of selected tasks is the only input, and it decides both the
# heading and the body, which are pluralised and carry the count.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Widgets/MultiSelectToolbar.vala
#
#   Raised by the Delete entry in the selection toolbar's overflow popover.
#
#   <Adw.AlertDialog>
#     heading: "Delete %d To-Do" / "Delete %d To-Dos"
#              ("Delete To-Do" when the selection is empty)
#     body:    "Are you sure you want to delete this %d to-do?" /
#              "Are you sure you want to delete these %d to-dos?"
#              ("Are you sure you want to delete this to-do?" when empty)
#     responses:
#       cancel — "Cancel"
#       delete — "Delete"   (DESTRUCTIVE)
#   </Adw.AlertDialog>
#
#   On "delete" every selected task is deleted and the selection is cleared,
#   which closes the toolbar as well as the dialog.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog  badge
# note    Count-pluralised destructive confirm, the count read from the selection in the URL;
#         deleting clears the selection, which closes the MultiSelectToolbar too.
