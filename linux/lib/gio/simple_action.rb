module Gio
  class SimpleAction
    def self.action_name
      name.split("::").last
          .gsub(/([A-Z]+)([A-Z][a-z])/, '\1-\2')
          .gsub(/([a-z\d])([A-Z])/, '\1-\2')
          .downcase
    end

    def initialize(owner = nil, *super_args)
      @owner = owner
      @window = owner
      @app = owner

      name = self.class.action_name

      if super_args.empty?
        super("name" => name)
      else
        super("name" => name, "parameter-type" => super_args.first)
      end

      signal_connect("activate") { on_activate }
    end

    def on_activate(*)
    end
  end
end
