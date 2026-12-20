# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.

require "mkmf"

unless pkg_config("gio-2.0")
  abort "gio-2.0 is required"
end

$CFLAGS += " -Wall -Wextra"

create_makefile("callback_dispatch")
