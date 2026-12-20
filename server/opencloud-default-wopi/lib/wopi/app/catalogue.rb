# frozen_string_literal: true

# The one file here that [MS-WOPI] cannot write: the protocol defines the shape of a discovery
# document, never its contents. What a client opens is the client's own business.

module Wopi
  module App
    # Which extensions this client opens, with which actions.
    #
    # Taken from the Operaton Modeler's own TabsProvider (client/src/app/TabsProvider.js), which
    # is this client's desktop counterpart and the thing it has to agree with: BPMN on `bpmn` and
    # `xml`, DMN on `dmn` and `xml`, forms on `form`. Its CMMN tab is gone -- only the packaging
    # (electron-builder.json, mime-types.xml, filter-extensions.js) still mentions it -- so
    # nothing here claims `cmmn` either.
    #
    # ONE APP, NOT THREE. The modeler decides which editor a file gets by parsing its root
    # namespace, not by its extension, which is why `bpmn` and `dmn` both also claim `xml`. A
    # discovery document has no contents to parse: the host picks an app from the extension alone
    # and POSTs to that app's action URL. Three apps would therefore have to guess at `xml`, so
    # there is one, and `Wopi::App::Diagram` does the parse this side once the file is fetched.
    #
    # The name is one token because it is also a URL segment -- DiscoveryBuilder builds
    # `<origin>/<action>/<app.downcase>` -- and because the host shows it verbatim in "Open with"
    # and plaat-fm turns it into a route directory (src/extensions/office/routes/Operaton).
    #
    # `requires` is section 3.1.5.1.1.2.3.2's st_wopi-action-requirements, naming the server
    # capabilities an action needs. Everything that writes asks for `update,locks`, so a host
    # which cannot honour PutFile and the lock calls does not offer it; `view` asks for nothing.
    CATALOGUE = {
      "Operaton" => {
        fav_icon_url: "/icons/operaton.svg",
        extensions: {
          "bpmn" => [
            {name: "edit", default: true, requires: "update,locks"},
            {name: "editnew", requires: "update,locks"},
            {name: "view"},
            {name: "embedview"}
          ],
          "dmn" => [
            {name: "edit", default: true, requires: "update,locks"},
            {name: "editnew", requires: "update,locks"},
            {name: "view"},
            {name: "embedview"}
          ],
          "form" => [
            {name: "edit", default: true, requires: "update,locks"},
            {name: "editnew", requires: "update,locks"},
            {name: "view"},
            {name: "embedview"}
          ],
          # The modeler opens `.xml` too, and `.bpmn20.xml` reaches WOPI as plain `xml` because
          # an extension here is the last dot-segment and nothing more. Neither action is the
          # default: a host that asked us first for every XML file in a drive would be wrong,
          # and an "Open with" entry is what the modeler's own file dialog offers.
          "xml" => [
            {name: "view"},
            {name: "edit", requires: "update,locks"}
          ]
        }
      }
    }.freeze
  end
end
