# frozen_string_literal: true

# /_apps/contacts/contacts/:contactId/qr — QR Code [api]
#
# Contacts: src/contacts-qr-code-dialog.vala
#
# The QR bitmap the dialog shows.
#
# AFFORDANCE. None of its own. Upstream the bitmap is not fetched — `win.show-contact-qr-code`
# ("Share as QR Code" in `contact_hamburger_menu_popover`, on the right header's
# `contact_hamburger_menu_button`, visible only in UiState.SHOWING) presents a
# `QrCodeDialog.for_contact (selected)`, and that constructor generates the image into its own
# `Gtk.Picture qr_image` as a side effect. This route exists only because the web dialog
# (`contacts/[contactId]/qr.rb`) needs an `<img src>` where GTK had a GdkPaintable handed
# straight to a widget.
#
# WHERE THE CONTENT IS GENERATED. Two steps, both inside `QrCodeDialog.for_contact`. First the
# payload: `Io.VCardExportOperation` over a one-element list into a resizable
# `GLib.MemoryOutputStream`, a NUL byte appended, `steal_data ()` taken as a string — so the QR
# encodes EXACTLY THE SAME vCard 3.0 bytes that `contacts/[contactId]/export+api.rb` serves,
# avatar omitted and all, one record per persona. Then the bitmap:
# `QRencode.QRcode.encodeString (content, 0, EcLevel.M, Mode.B8, 1)` — version 0 (automatic),
# error correction level M, 8-bit mode, case-sensitive — and each module is expanded to
# `max (1, size / result.width)` square pixels of 0x00 or 0xff into a `Gdk.MemoryTexture` in
# `Gdk.MemoryFormat.R8G8B8`, stride `total_size * 3`.
#
# WHAT COMES BACK. The same square bitmap, as PNG — there is no mime type upstream, because the
# bytes never left the process and were never a file. The target edge is `QR_IMAGE_SIZE` 300
# multiplied by the widget's scale factor, and the dialog's `Picture` is `height-request: 200`
# with `can-shrink: true`, so 300 is a request and not a guarantee; here the scale factor is the
# browser's, so the size belongs in the URL as an optional parameter and the natural answer is
# the module grid at an integer pixel multiple, as upstream computes it. No
# `content-disposition` — this one is displayed, not downloaded.
#
# NO TOAST, NO WRITES. A pure read. Nothing is logged as an Operation either: the
# VCardExportOperation here is driven by a bare `op.execute.begin` rather than through
# `OperationList`, so unlike every other export it raises no toast and gets no uuid.
#
# IN THE URL. The contact id (upstream `get_selected_individual ()`), and the pixel size the
# dialog would have derived from its own scale factor.
