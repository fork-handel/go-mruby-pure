# frozen_string_literal: true

module RuboCop
  module Cop
    module PlaatFm
      # Ensures every keyboard shortcut registered with set_accels_for_action has corresponding coverage in UI shortcut tests.
      class ShortcutTestCoverage < ::RuboCop::Cop::Base
        MSG = "Shortcut `%<action>s` has no corresponding UI shortcut test coverage."

        # Exercising this one would end the application the UI suite shares.
        EXCLUDED = ["app.quit"].freeze

        def on_send(node)
          if node.method_name == :set_accels_for_action
            action_name = extract_action_name(node.first_argument)
            if action_name && !action_name.empty? && !EXCLUDED.include?(action_name) && !shortcut_covered?(action_name)
              add_offense(node.first_argument || node, message: format(MSG, action: action_name))
            end
          end
        end

        private

          def extract_action_name(node)
            if node.nil?
              nil
            elsif node.str_type?
              node.value
            elsif node.dstr_type?
              # e.g. "win.go-to-tab(#{i})" -> "win.go-to-tab("
              node.children.filter_map { |child|
                if child.str_type?
                  child.value
                end
              }.join
            else
              nil
            end
          end

          def shortcut_covered?(action_name)
            coverage_patterns_for(action_name).any? { |pattern|
              shortcut_test_files.any? { |path|
                test_file_contents(path).include?(pattern)
              }
            }
          end

          def coverage_patterns_for(action_name)
            patterns = [action_name]
            # For parameterized actions like "win.go-to-tab(", also accept the base name.
            if action_name.include?("(")
              patterns << action_name.split("(", 2).first
            end
            patterns.uniq.reject(&:empty?)
          end

          def shortcut_test_files
            @shortcut_test_files ||= begin
              root = linux_root
              paths = Dir.glob(File.join(root, "test", "ui", "**", "*shortcut*.rb"))
              if paths.empty?
                paths = Dir.glob(File.join(root, "test", "ui", "**", "*.rb"))
              end
              paths.sort
            end
          end

          def test_file_contents(path)
            @test_file_contents ||= {}
            @test_file_contents[path] ||= File.read(path)
          end

          def linux_root
            @linux_root ||= begin
              # processed_source.path is absolute in rubocop runs; find linux/ root.
              path = processed_source&.path
              if path
                dir = File.dirname(File.expand_path(path))
                while dir != "/" && File.basename(dir) != "linux"
                  dir = File.dirname(dir)
                end
                if File.basename(dir) == "linux"
                  dir
                else
                  Dir.pwd
                end
              else
                Dir.pwd
              end
            end
          end
      end
    end
  end
end
