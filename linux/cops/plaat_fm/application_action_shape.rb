# frozen_string_literal: true

# rubocop:disable Nathank/CommentStructure
# Validates that the Application's `Actions` module matches the tree the GTK DSL
# builds for it. The DSL call below IS the specification; the check is a match
# against it.
#
# `Gio::SimpleAction#initialize` derives the action name from the class name and
# connects "activate" to `on_activate`, so neither an `initialize` nor a
# `signal_connect` belongs in an action subclass.
# rubocop:enable Nathank/CommentStructure

# TODO: the DSL is not yet packaged; this points at the working checkout.
unless $LOAD_PATH.include?(File.expand_path("~/work/ast/lib"))
  $LOAD_PATH.unshift(File.expand_path("~/work/ast/lib"))
end

require "syntax_tree"
require "ast/gtk/dsl"

module RuboCop
  module Cop
    module PlaatFm
      class ApplicationActionShape < ::RuboCop::Cop::Base
        include Ast::Gtk::DSL

        MSG_MISSING = "an Adwaita::Application subclass must declare an Actions module"

        # Anchor: only Adwaita::Application subclasses are checked.
        APPLICATIONS = SyntaxTree::Search.new(
          SyntaxTree::Pattern.new(
            'SyntaxTree::ClassDeclaration[superclass: SyntaxTree::ConstPathRef[' \
              'parent: SyntaxTree::VarRef[value: SyntaxTree::Const[value: "Adwaita"]], ' \
              'constant: SyntaxTree::Const[value: "Application"]]]'
          ).compile
        )

        # Only the Actions module is matched, so the rest of the class - constants, readers, initialize, memoized accessors - is free to be anything.
        ACTIONS = SyntaxTree::Search.new(
          SyntaxTree::Pattern.new(
            'SyntaxTree::ModuleDeclaration[' \
              'constant: SyntaxTree::ConstRef[constant: SyntaxTree::Const[value: "Actions"]]]'
          ).compile
        )

        # Opening a window is identical in NewWindow and CloneWindow.
        def present_new_window = [
          Const("PlaatFm::Ui::Window", calls: [
            Call(:new, args: [Ivar("@app")]),
            TapBlock("window", body: [Var(VarRef(Ident("window")), calls: [Call(:present)])])
          ])
        ]

        # A parsed module body opens with a VoidStmt, which StatementList only emits for an empty body.
        def pattern = Namespace("Actions", body: [
          VoidStmt(),

          ClassWidget(name: "NewWindow", superclass: "Gio::SimpleAction", body: [
            Def(:on_activate, body: self.present_new_window)
          ]),

          ClassWidget(name: "CloneWindow", superclass: "Gio::SimpleAction", body: [
            Def(:on_activate, body: [
              Local("source", Binary(Ivar("@app", calls: [Call(:active_window)]), :"||",
                                     Ivar("@app", calls: [Call(:windows), Call(:first)]))),
              *self.present_new_window
            ])
          ]),

          ClassWidget(name: "Quit", superclass: "Gio::SimpleAction", body: [
            Def(:on_activate, body: [
              Comment("# Nautilus app.quit: orderly close of each window via its canonical close routine", false),
              Ivar("@app", calls: [Call(:windows), Call(:to_a), Call(:each, args: [BlockPass(:close)])]),
              Ivar("@app", calls: [Call(:quit)])
            ])
          ]),

          ClassWidget(name: "Kill", superclass: "Gio::SimpleAction", body: [
            Def(:on_activate, body: [Ivar("@app", calls: [Call(:quit)])])
          ])
        ])

        def on_new_investigation
          APPLICATIONS.scan(SyntaxTree.parse(processed_source.raw_source)) do |application|
            actions = ACTIONS.scan(application).first

            if actions.nil?
              if self.require_actions_exist?
                add_offense(self.range(application), message: MSG_MISSING)
              end
              next
            end

            case actions
            when pattern then next
            else add_offense(self.range(actions), message: "expected:\n#{self.render(pattern)}")
            end
          end
        end

        private

          def require_actions_exist?
            cop_config.fetch("RequireActionsExist", true)
          end

          def render(node)
            SyntaxTree::Formatter.format(+"", node)
          end

          # syntax_tree reports character offsets; RuboCop wants a source range.
          def range(node)
            ::Parser::Source::Range.new(
              processed_source.buffer, node.location.start_char, node.location.end_char
            )
          end
      end
    end
  end
end
