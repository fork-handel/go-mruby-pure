# frozen_string_literal: true

# /_apps/contacts/config — this app's extension config [api]
#
# What the host should draw for us, fetched once at boot from the endpoint
# /api/apps names. Layout is config and travels over HTTP; only events travel
# over the app channel. That ordering is the point: the sidebar and the New
# button exist before the frame has ever been opened, and a filter result does
# not re-send the UI.
#
# A component is named, never shipped -- the host owns them (plaat-fm's
# components/adw) and resolves the name. A prop called `on*` is an action
# name, not a function: the host supplies the closure and fires the action
# back at us over the channel.

require "json"

get("/") do
  content_type("application/json")
  # Public layout, no user data: readable from the dev host, which is a
  # different origin to the server it fetches this from.
  headers("access-control-allow-origin" => "*")

  JSON.generate(
    appInfo: {
      id: "contacts",
      name: "Contacts",
      icon: "contact"
    },
    extensions: [
      {
        id: "app.contacts.primary-action",
        type: "customComponent",
        extensionPointIds: ["app.runtime.primary-action"],
        node: {
          component: "GtkButton",
          props: {
            onPress: "contacts.new",
            accessibilityRole: "button",
            accessibilityLabel: "New contact",
            className: "h-8 flex-row items-center gap-[7px] rounded-lg bg-primary pl-2.5 pr-3",
          },
          children: {
            children: [
              {component: "GtkImage", props: {name: "plus", size: 16, className: "text-primary-foreground"}},
              {
                component: "GtkLabel",
                props: {
                  children: "New contact",
                  className: "text-[13.5px] font-semibold text-primary-foreground",
                },
              },
            ],
          },
        },
      },
      {
        id: "app.contacts.sidebar-nav.filter",
        type: "customComponent",
        extensionPointIds: ["app.sidebar-nav.main"],
        node: {
          component: "GtkSearchBar",
          props: {
            # It narrows the list in place rather than searching anywhere, so
            # it reads apart from the global search. No `value`: the text being
            # typed is the host's own state, not ours.
            placeholder: "Filter",
            icon: "filter",
            # A write, not an action: the text lands in host state and the
            # list's filter reads it, so typing narrows with no round trip.
            onChangeText: {"$write": "contacts.filter"},
          },
        },
      },
      {
        id: "app.contacts.sidebar-nav.list",
        type: "customComponent",
        extensionPointIds: ["app.sidebar-nav.main"],
        node: {
          component: "GtkScrolledWindow",
          props: {
            className: "min-h-0 flex-1",
            # The template below is rendered once per row of this model. The
            # rows arrive as a SET_MODEL event; this layout never moves again.
            model: {
              "$model": "contacts.cards",
              filter: {property: "title", search: {"$state": "contacts.filter"}},
              sort: [{property: "favorite", desc: true}, {property: "title"}],
            },
          },
          template: {
            # The row the files list uses, so selection is drawn the same way.
            # `selected` is the open contact, which the app publishes as state.
            component: "GtkColumnViewRow",
            props: {
              selected: {
                "$closure": "core.eq",
                args: [{"$item": "id"}, {"$state": "contacts.selected"}],
              },
              onPress: {action: "contacts.open", target: {"$item": "id"}},
            },
            children: {
              children: [
                {
                  component: "AdwActionRow",
                  props: {title: {"$item": "title"}, subtitle: {"$item": "subtitle"}},
                  children: {
                    prefix: [{component: "AdwAvatar", props: {name: {"$item": "title"}, size: 32}}],
                  },
                },
              ],
            },
          },
        },
      },
    ],
  )
end
