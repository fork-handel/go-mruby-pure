# frozen_string_literal: true

# /_apps/tasks/attachments — Attachment bytes [api]
#
# Planify: core/Objects/Attachment.vala
#
# Attachment bytes for an item's attachment list and for opening one.
# ── No widget tree: this route answers with bytes ─────────────────────────
#
# Where the bytes come from in Planify: Objects.Attachment is a database row only — id,
# item_id, file_type, file_name, file_size and file_path. file_path is always a URI, and
# Planify only ever writes a local one: Widgets.Attachments.upload_files takes the file
# the chooser returned, reads its size and content type, and stores file.get_uri (). To
# open one, Widgets.AttachmentRow.open_file does GLib.File.new_for_uri (file_path),
# refuses an empty path, errors "File no longer exists" if the file is gone, and otherwise
# launches the handler for the file's scheme or content type. There is no remote case:
# neither the Todoist nor the CalDAV backend fills an attachment from a server URL, so a
# resolution is nothing more than path plus existence check, and the port's remote/proxy
# half has no counterpart upstream.
#
# What the caller may ask for: an attachment by id, either as metadata (name, type, size)
# or as the file itself to inline or download, with the missing-file case answered as
# "no longer exists" rather than an empty body.
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  -
# note    no UI: answers with attachment bytes or metadata.
