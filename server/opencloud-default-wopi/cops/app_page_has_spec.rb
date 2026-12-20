# frozen_string_literal: true

module RuboCop
  module Cop
    module Local
      class AppPageHasSpec < Base
        MSG = "This page has no spec; add `%<expected>s`."

        def root = cop_config.fetch("Root", "app")

        def specs = cop_config.fetch("Specs", "tests/rack")

        def on_new_investigation
          expected_spec(processed_source.file_path).then do |spec|
            unless spec.nil? || File.exist?(spec)
              add_global_offense(format(MSG, expected: relative(spec)))
            end
          end
        end

        private

        def expected_spec(path)
          parts = path.to_s.split(File::SEPARATOR)
          index = parts.rindex(root)
          segments = index && parts[(index + 1)..]

          unless segments.nil? || segments.empty?
            File.join(
              *parts[0...index],
              specs,
              *segments[0..-2],
              segments[-1].sub(/\.rb\z/, "_spec.rb")
            )
          end
        end

        def relative(spec) = spec.delete_prefix("#{Dir.pwd}/")
      end
    end
  end
end
