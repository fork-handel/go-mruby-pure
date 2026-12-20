# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] sections 2.2.3 and 3.1.5.1.1.2.3.3.
# Do not edit here: change it there and copy the file across.

module Wopi
  # The URI parameters and action-URL placeholders [MS-WOPI] defines.
  module UriParameters
    # Section 2.2.3: the parameters every WOPI request carries.
    REQUIRED = ["token", "id", "sc"].freeze

    # Section 3.1.5.1.1.2.3.3: the placeholders an action's urlsrc can
    # contain, as `<name=PLACEHOLDER&>`. A client that understands one
    # replaces it; one it does not understand it removes.
    PLACEHOLDERS = {
      "UI_LLCC" => "Indicates that the WOPI server includes the preferred UI language in the format as specified in [RFC1766].",
      "DC_LLCC" => "Indicates that the WOPI server includes preferred data language in the format as specified in [RFC1766] for cases where language can affect data calculation.",
      "EMBEDDED" => "Indicates that the WOPI server includes the value \"true\" to use the output of this action embedded in a web page.",
      "DISABLE_ASYNC" => "Indicates that the WOPI server includes the value \"true\" to prevent the attendee from navigating a file. For example, when using the attendee action (see st_wopi-action-values in section 3.1.5.1.1.2.3.1).",
      "DISABLE_BROADCAST" => "Indicates that the WOPI server includes the value \"true\" to load a view of the document that does not create or join a broadcast session. This view looks and behaves like a regular broadcast frame.",
      "FULLSCREEN" => "Indicates that the WOPI server includes the value \"true\" to load the file type in full-screen mode.",
      "RECORDING" => "Indicates that the WOPI server includes the value \"true\" to load the file type with a minimal user interface.",
      "THEME_ID" => "Indicates that the WOPI server includes a value to designate the theme used. Current values are \"1\" to indicate a light-colored theme and \"2\" to indicate a darker colored theme.",
      "BUSINESS_USER" => "Indicates that the WOPI server includes the value \"1\" to indicate that the user is a business user.",
      "DISABLE_CHAT" => "Indicates that the WOPI server includes the value \"1\" to load a view of the document that does not create or join a chat session. The following W3C XML schema ([XMLSCHEMA1] section 2.1) fragment specifies the contents of this simple type. Additionally, WOPI servers MUST append to the WOPISrc any query string parameters included with the WOPI server URL that begin with the characters: \"wd\". That is, if the WOPI server receives a request from a browser that indicates to the WOPI server that the browser wishes to call a WOPI client action, then all query string parameters included on the request to the WOPI server MUST be passed through on the WOPISrc.",
    }.freeze
  end
end
