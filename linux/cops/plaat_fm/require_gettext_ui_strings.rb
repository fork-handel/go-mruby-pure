# frozen_string_literal: true

module RuboCop
  module Cop
    module PlaatFm
      class RequireGettextUiStrings < ::RuboCop::Cop::Base
        MSG = "Wrap UI string literals in gettext (_()/gettext/N_ as appropriate)."

        UI_SINK_METHODS = %i[
          set_title set_subtitle set_label set_text set_tooltip_text
          set_primary_text set_secondary_text set_description
          set_placeholder_text set_markup
          title= subtitle= label= text= tooltip_text=
          placeholder_text= primary_text= secondary_text= description=
        ].freeze

        GETTEXT_METHODS = %i[_ gettext N_].freeze

        def on_send(node)
          if node.method_name == :add_titled
            args = node.arguments
            if args.length >= 3
              arg = args[2]
              if bare_ui_string?(arg)
                add_offense(arg)
              end
            end
          else
            if UI_SINK_METHODS.include?(node.method_name)
              arg = node.first_argument
              if !arg.nil? && bare_ui_string?(arg)
                add_offense(arg)
              end
            end
          end
        end

        private

          def bare_ui_string?(node)
            if !node&.str_type?
              false
            else
              if gettext_wrapped?(node)
                false
              else
                true
              end
            end
          end

          def gettext_wrapped?(node)
            parent = node.parent
            if !parent&.send_type?
              false
            else
              GETTEXT_METHODS.include?(parent.method_name)
            end
          end
      end
    end
  end
end
