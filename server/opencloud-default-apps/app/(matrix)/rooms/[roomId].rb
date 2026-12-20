# frozen_string_literal: true

# The avatar slot is held even when the header is hidden, so a run of
# messages from one sender stays aligned with the first.

# Pinned to the bottom until the reader scrolls up, then this appears.

# Not a router.post: the receipt branch answers 204, and Inertia reads a
# response without an x-inertia header as an http exception.

# Fractal's Room Menu, with its items and order. Leave and Forget are a Form rather
# than a Link because they act, and Forget only appears once the room has been left.

# MessageToolbar. Enter sends, shift+Enter is a newline, and the paperclip posts the
# file on its own as multipart -- an attachment is an upload then a message, so it
# cannot ride along with the text.
