require "glib2"

module Log
  DOMAIN = "plaat-fm"

  module_function

  def debug(message)
    GLib::Log.log(DOMAIN, GLib::Log::LEVEL_DEBUG, message.to_s)
  end

  def info(message)
    GLib::Log.log(DOMAIN, GLib::Log::LEVEL_INFO, message.to_s)
  end

  def message(message)
    GLib::Log.log(DOMAIN, GLib::Log::LEVEL_MESSAGE, message.to_s)
  end

  def warning(message)
    GLib::Log.log(DOMAIN, GLib::Log::LEVEL_WARNING, message.to_s)
  end

  def error(message)
    GLib::Log.log(DOMAIN, GLib::Log::LEVEL_CRITICAL, message.to_s)
  end
end