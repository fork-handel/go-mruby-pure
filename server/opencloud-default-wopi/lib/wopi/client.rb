# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.
# Do not edit here: change it there and copy the file across.

require "json"
require "net/http"
require "uri"

require_relative "headers"
require_relative "operations"
require_relative "proof"
require_relative "response"
require_relative "bodies/add_activities_request"
require_relative "bodies/add_activities_response"
require_relative "bodies/check_file_info_response"
require_relative "bodies/check_folder_info_response"
require_relative "bodies/check_policy_request"
require_relative "bodies/check_policy_response"
require_relative "bodies/check_user_access_request"
require_relative "bodies/check_user_access_response"
require_relative "bodies/enumerate_children_response"
require_relative "bodies/get_activities_request"
require_relative "bodies/get_activities_response"
require_relative "bodies/get_file_user_value_request"
require_relative "bodies/get_file_user_value_response"
require_relative "bodies/get_share_url_response"
require_relative "bodies/grant_user_access_request"
require_relative "bodies/grant_user_access_response"
require_relative "bodies/put_relative_file_response"
require_relative "bodies/read_secure_store_response"
require_relative "bodies/rename_file_response"
require_relative "bodies/set_file_user_value_request"

module Wopi
  # A WOPI client, calling a WOPI server.
  #
  # One method per operation in [MS-WOPI] section 3.3.5, each generated from
  # the operation table: the verb, path and X-WOPI-Override come from the
  # spec, and the arguments are the headers it marks Required, so a call the
  # protocol would reject for a missing header cannot be written.
  #
  # @example
  #   client = Wopi::Client.new(wopi_src: src, access_token: token)
  #   info = client.check_file_info.parsed
  #   lock = client.lock(lock: "my-lock-id")
  class Client
    # @attribute wopi_src [String] the WOPISrc the client was handed.
    # @attribute access_token [String] the token to present.
    attr_reader :wopi_src, :access_token

    # @parameter wopi_src [String] a WOPISrc, as section 3.1.5.1.1.2.3.3
    #   defines it: the server's URL for one file or folder.
    # @parameter access_token [String] the token the server issued.
    # @parameter proof_key [OpenSSL::PKey::RSA, nil] the client's proof key.
    #   When given, every request is signed; servers that validate proofs
    #   reject requests that are not.
    # @parameter app_endpoint [String, nil] X-WOPI-AppEndpoint, for the
    #   server's logs.
    def initialize(wopi_src:, access_token:, proof_key: nil, app_endpoint: nil)
      @wopi_src = wopi_src
      @access_token = access_token
      @proof_key = proof_key
      @app_endpoint = app_endpoint
    end

# Sends activities about the file to the server.<1>
    #
    # [MS-WOPI] section 3.3.5.1.1: POST /files/<id>/activities, X-WOPI-Override: ADD_ACTIVITIES.
    #
    # @parameter body [Hash, Dry::Struct] the request body.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.1.
    # @returns [Wopi::Response] the server's answer.
    def add_activities(body: nil, headers: {})
      call(
        OPERATIONS.fetch("AddActivities"),
        body: body,
        headers: headers
      )
    end

    # Return information about the file and permissions that the current user has relative to that file.
    #
    # [MS-WOPI] section 3.3.5.1.2: GET /files/<id>.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.2.
    # @returns [Wopi::Response] the server's answer.
    def check_file_info(headers: {})
      call(
        OPERATIONS.fetch("CheckFileInfo"),
        body: nil,
        headers: headers
      )
    end

    # Checks the policy on a file.<70>
    #
    # [MS-WOPI] section 3.3.5.1.3: POST /files/<id>, X-WOPI-Override: CHECK_POLICY.
    #
    # @parameter body [Hash, Dry::Struct] the request body.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.3.
    # @returns [Wopi::Response] the server's answer.
    def check_policy(body: nil, headers: {})
      call(
        OPERATIONS.fetch("CheckPolicy"),
        body: body,
        headers: headers
      )
    end

    # Checks what kind of access one or more users have to the file.<71>
    #
    # [MS-WOPI] section 3.3.5.1.4: POST /files/<id>, X-WOPI-Override: CHECK_USER_ACCESS.
    #
    # @parameter body [Hash, Dry::Struct] the request body.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.4.
    # @returns [Wopi::Response] the server's answer.
    def check_user_access(body: nil, headers: {})
      call(
        OPERATIONS.fetch("CheckUserAccess"),
        body: body,
        headers: headers
      )
    end

    # Delete a file.
    #
    # [MS-WOPI] section 3.3.5.1.5: POST /files/<id>, X-WOPI-Override: DELETE.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.5.
    # @returns [Wopi::Response] the server's answer.
    def delete_file(headers: {})
      call(
        OPERATIONS.fetch("DeleteFile"),
        body: nil,
        headers: headers
      )
    end

    # Make a change or create a new file in a location relative to the current file or folder using the standards defined by [MS-FSSHTTP].
    #
    # [MS-WOPI] section 3.3.5.1.6: POST /files/<id>, X-WOPI-Override: COBALT.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.6.
    # @returns [Wopi::Response] the server's answer.
    def execute_cell_storage_relative_request(headers: {})
      call(
        OPERATIONS.fetch("ExecuteCellStorageRelativeRequest"),
        body: nil,
        headers: headers
      )
    end

    # Make a change to a file using the standards defined by [MS-FSSHTTP].
    #
    # [MS-WOPI] section 3.3.5.1.7: POST /files/<id>, X-WOPI-Override: COBALT.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.7.
    # @returns [Wopi::Response] the server's answer.
    def execute_cell_storage_request(headers: {})
      call(
        OPERATIONS.fetch("ExecuteCellStorageRequest"),
        body: nil,
        headers: headers
      )
    end

    # Queries activities about the file from the WOPI server. <72>
    #
    # [MS-WOPI] section 3.3.5.1.8: POST /files/<id>/activities, X-WOPI-Override: GET_ACTIVITIES.
    #
    # @parameter body [Hash, Dry::Struct] the request body.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.8.
    # @returns [Wopi::Response] the server's answer.
    def get_activities(body: nil, headers: {})
      call(
        OPERATIONS.fetch("GetActivities"),
        body: body,
        headers: headers
      )
    end

    # Queries file and user specific values from the WOPI server.<73>
    #
    # [MS-WOPI] section 3.3.5.1.9: POST /files/<id>, X-WOPI-Override: GET_FILE_USER_VALUE.
    #
    # @parameter body [Hash, Dry::Struct] the request body.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.9.
    # @returns [Wopi::Response] the server's answer.
    def get_file_user_value(body: nil, headers: {})
      call(
        OPERATIONS.fetch("GetFileUserValue"),
        body: body,
        headers: headers
      )
    end

    # Retrieve a lock for editing a file.<74>
    #
    # [MS-WOPI] section 3.3.5.1.10: POST /files/<id>, X-WOPI-Override: GET_LOCK.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.10.
    # @returns [Wopi::Response] the server's answer.
    def get_lock(headers: {})
      call(
        OPERATIONS.fetch("GetLock"),
        body: nil,
        headers: headers
      )
    end

    # Gets a link to a file through which a user is able to operate on a file in a limited way. For example, a user might be allowed to change a file in the course of filling out a form while not having permission to freely edit the file.
    #
    # [MS-WOPI] section 3.3.5.1.11: POST /files/<id>, X-WOPI-Override: GET_RESTRICTED_LINK.
    #
    # @parameter restricted_link [String] X-WOPI-RestrictedLink. Required.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.11.
    # @returns [Wopi::Response] the server's answer.
    def get_restricted_link(restricted_link:, headers: {})
      call(
        OPERATIONS.fetch("GetRestrictedLink"),
        body: nil,
        headers: { "X-WOPI-RestrictedLink" => restricted_link.to_s }.merge(headers)
      )
    end

    # Gets a URI to the file that is suitable for sharing with other users.<75>
    #
    # [MS-WOPI] section 3.3.5.1.12: POST /files/<id>, X-WOPI-Override: GET_SHARE_URL.
    #
    # @parameter url_type [String] X-WOPI-UrlType. Required.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.12.
    # @returns [Wopi::Response] the server's answer.
    def get_share_url(url_type:, headers: {})
      call(
        OPERATIONS.fetch("GetShareUrl"),
        body: nil,
        headers: { "X-WOPI-UrlType" => url_type.to_s }.merge(headers)
      )
    end

    # Requests that one or more users be granted a particular type of access to the file.<76>
    #
    # [MS-WOPI] section 3.3.5.1.13: POST /files/<id>, X-WOPI-Override: GRANT_USER_ACCESS.
    #
    # @parameter body [Hash, Dry::Struct] the request body.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.13.
    # @returns [Wopi::Response] the server's answer.
    def grant_user_access(body: nil, headers: {})
      call(
        OPERATIONS.fetch("GrantUserAccess"),
        body: body,
        headers: headers
      )
    end

    # Take a lock for editing a file.
    #
    # [MS-WOPI] section 3.3.5.1.14: POST /files/<id>, X-WOPI-Override: LOCK.
    #
    # @parameter lock [String] X-WOPI-Lock. Required.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.14.
    # @returns [Wopi::Response] the server's answer.
    def lock(lock:, headers: {})
      call(
        OPERATIONS.fetch("Lock"),
        body: nil,
        headers: { "X-WOPI-Lock" => lock.to_s }.merge(headers)
      )
    end

    # Create a new file on the WOPI server based on the current file.
    #
    # [MS-WOPI] section 3.3.5.1.15: POST /files/<id>, X-WOPI-Override: PUT_RELATIVE.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.15.
    # @returns [Wopi::Response] the server's answer.
    def put_relative_file(headers: {})
      call(
        OPERATIONS.fetch("PutRelativeFile"),
        body: nil,
        headers: headers
      )
    end

    # Stores user information on the WOPI server.<78>
    #
    # [MS-WOPI] section 3.3.5.1.16: POST /files/<id>, X-WOPI-Override: PUT_USER_INFO.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.16.
    # @returns [Wopi::Response] the server's answer.
    def put_user_info(headers: {})
      call(
        OPERATIONS.fetch("PutUserInfo"),
        body: nil,
        headers: headers
      )
    end

    # Access the WOPI server's implementation of a secure store as specified in [MS-SSWPS]<79>. Note that the WOPI client is not required to implement [MS-SSWPS]. However, an understanding of the protocol and the acquisition of information that is part of the protocol is required to use ReadSecureStore.
    #
    # [MS-WOPI] section 3.3.5.1.17: POST /files/<id>, X-WOPI-Override: READ_SECURE_STORE.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.17.
    # @returns [Wopi::Response] the server's answer.
    def read_secure_store(headers: {})
      call(
        OPERATIONS.fetch("ReadSecureStore"),
        body: nil,
        headers: headers
      )
    end

    # Refresh an existing lock for modifying a file.
    #
    # [MS-WOPI] section 3.3.5.1.18: POST /files/<id>, X-WOPI-Override: REFRESH_LOCK.
    #
    # @parameter lock [String] X-WOPI-Lock. Required.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.18.
    # @returns [Wopi::Response] the server's answer.
    def refresh_lock(lock:, headers: {})
      call(
        OPERATIONS.fetch("RefreshLock"),
        body: nil,
        headers: { "X-WOPI-Lock" => lock.to_s }.merge(headers)
      )
    end

    # Renames a file.<80>
    #
    # [MS-WOPI] section 3.3.5.1.19: POST /files/<id>, X-WOPI-Override: RENAME_FILE.
    #
    # @parameter lock [String] X-WOPI-Lock. Required.
    # @parameter requested_name [String] X-WOPI-RequestedName. Required.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.19.
    # @returns [Wopi::Response] the server's answer.
    def rename_file(lock:, requested_name:, headers: {})
      call(
        OPERATIONS.fetch("RenameFile"),
        body: nil,
        headers: { "X-WOPI-Lock" => lock.to_s, "X-WOPI-RequestedName" => requested_name.to_s }.merge(headers)
      )
    end

    # Revokes all links to a file through which a number of users are able to operate on a file in a limited way. For example, users might be allowed to change a file in the course of filling out a form while not having permission to freely edit the file. This operation will render all links of that type invalid.
    #
    # [MS-WOPI] section 3.3.5.1.20: POST /files/<id>, X-WOPI-Override: REVOKE_RESTRICTED_LINK.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.1.20.
    # @returns [Wopi::Response] the server's answer.
    def revoke_restricted_link(headers: {})
      call(
        OPERATIONS.fetch("RevokeRestrictedLink"),
        body: nil,
        headers: headers
      )
    end

    # Sets file and user specific values from the WOPI server. <81>
    #
    # [MS-WOPI] section 3.3.5.1.21: POST /files/<id>, X-WOPI-Override: SET_FILE_USER_VALUE.
    #
    # @parameter body [Hash, Dry::Struct] the request body.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.21.
    # @returns [Wopi::Response] the server's answer.
    def set_file_user_value(body: nil, headers: {})
      call(
        OPERATIONS.fetch("SetFileUserValue"),
        body: body,
        headers: headers
      )
    end

    # Release a lock for editing a file.
    #
    # [MS-WOPI] section 3.3.5.1.22: POST /files/<id>, X-WOPI-Override: UNLOCK.
    #
    # @parameter lock [String] X-WOPI-Lock. Required.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.22.
    # @returns [Wopi::Response] the server's answer.
    def unlock(lock:, headers: {})
      call(
        OPERATIONS.fetch("Unlock"),
        body: nil,
        headers: { "X-WOPI-Lock" => lock.to_s }.merge(headers)
      )
    end

    # Release and retake a lock for editing a file. This MUST be an atomic operation.
    #
    # [MS-WOPI] section 3.3.5.1.23: POST /files/<id>, X-WOPI-Override: LOCK.
    #
    # @parameter lock [String] X-WOPI-Lock. Required.
    # @parameter old_lock [String] X-WOPI-OldLock. Required.
    # @parameter headers [Hash] any further headers from section 3.3.5.1.23.
    # @returns [Wopi::Response] the server's answer.
    def unlock_and_relock(lock:, old_lock:, headers: {})
      call(
        OPERATIONS.fetch("UnlockAndRelock"),
        body: nil,
        headers: { "X-WOPI-Lock" => lock.to_s, "X-WOPI-OldLock" => old_lock.to_s }.merge(headers)
      )
    end

    # Return information about the folder and permissions that the current user has relative to that file.
    #
    # [MS-WOPI] section 3.3.5.2.1: GET /folders/<id>.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.2.1.
    # @returns [Wopi::Response] the server's answer.
    def check_folder_info(headers: {})
      call(
        OPERATIONS.fetch("CheckFolderInfo"),
        body: nil,
        headers: headers
      )
    end

    # Get a file.
    #
    # [MS-WOPI] section 3.3.5.3.1: GET /files/<id>/contents.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.3.1.
    # @returns [Wopi::Response] the server's answer.
    def get_file(headers: {})
      call(
        OPERATIONS.fetch("GetFile"),
        body: nil,
        headers: headers
      )
    end

    # Update a file on the WOPI server.
    #
    # [MS-WOPI] section 3.3.5.3.2: POST /files/<id>/contents, X-WOPI-Override: PUT.
    #
    # @parameter lock [String] X-WOPI-Lock. Required.
    # @parameter content [String] the file content.
    # @parameter headers [Hash] any further headers from section 3.3.5.3.2.
    # @returns [Wopi::Response] the server's answer.
    def put_file(lock:, content: nil, headers: {})
      call(
        OPERATIONS.fetch("PutFile"),
        content: content,
        headers: { "X-WOPI-Lock" => lock.to_s }.merge(headers)
      )
    end

    # The EnumerateChildren method returns the contents of a folder on the WOPI server.
    #
    # [MS-WOPI] section 3.3.5.4.1: GET /folders/<id>/children.
    #
    # @parameter headers [Hash] any further headers from section 3.3.5.4.1.
    # @returns [Wopi::Response] the server's answer.
    def enumerate_children(headers: {})
      call(
        OPERATIONS.fetch("EnumerateChildren"),
        body: nil,
        headers: headers
      )
    end

    # Makes one request, for any operation.
    #
    # The generated methods are wrappers on this. It is public because a
    # conformance harness wants to drive the operation table directly,
    # including with requests the spec says a server must refuse.
    #
    # @parameter operation [Wopi::Operation] which operation to perform.
    # @parameter body [Hash, Dry::Struct, nil] a JSON body, if it takes one.
    # @parameter content [String, nil] raw file content, for PutFile.
    # @parameter headers [Hash] headers to add.
    # @returns [Wopi::Response] the server's answer.
    def call(operation, body: nil, content: nil, headers: {})
      uri = uri_for(operation)
      request = request_for(operation, uri)

      protocol_headers(operation, uri).merge(headers.compact).each do |name, value|
        request[name] = value
      end

      attach(request, body, content)

      answered = Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == "https") do |http|
        http.request(request)
      end

      Response.new(
        operation: operation,
        status: answered.code.to_i,
        headers: answered.to_hash.transform_values(&:first),
        body: answered.body
      )
    end

    private

    # @parameter request [Net::HTTPRequest] the request being built.
    # @parameter body [Hash, Dry::Struct, nil] a JSON body.
    # @parameter content [String, nil] raw file content.
    # @returns [void]
    def attach(request, body, content)
      if !body.nil?
        request["content-type"] = "application/json"
        request.body = JSON.generate(body.respond_to?(:to_wire) ? body.to_wire : body)
      elsif !content.nil?
        request["content-type"] = "application/octet-stream"
        request.body = content
      end
    end

    # The URL for an operation.
    #
    # A WOPISrc already addresses one file — `https://host/wopi/files/42` — so
    # an operation's path contributes only what it adds beyond the resource:
    # `/contents`, `/children`, `/activities`. The access token goes in the
    # query string, as section 2.2.3 requires.
    #
    # @parameter operation [Wopi::Operation] the operation.
    # @returns [URI] where to send it.
    def uri_for(operation)
      suffix = operation.path.sub(%r{\A/(files|folders)/<id>}, "")
      uri = URI("#{wopi_src}#{suffix}")
      carried = URI.decode_www_form(uri.query.to_s).reject { |(name, _value)| name == "access_token" }
      uri.query = URI.encode_www_form(carried + [["access_token", access_token]])

      uri
    end

    # @parameter operation [Wopi::Operation] the operation.
    # @parameter uri [URI] where it is going.
    # @returns [Net::HTTPRequest] the request object for its verb.
    def request_for(operation, uri)
      case operation.verb
      when "GET" then Net::HTTP::Get.new(uri)
      when "POST" then Net::HTTP::Post.new(uri)
      when "PUT" then Net::HTTP::Put.new(uri)
      else raise ArgumentError, "#{operation.name} has verb #{operation.verb}"
      end
    end

    # The headers every request carries: the Authorization of section 2.2.1,
    # the operation's own X-WOPI-Override, and the proof of section 5.1.
    #
    # @parameter operation [Wopi::Operation] the operation.
    # @parameter uri [URI] where it is going.
    # @returns [Hash] the headers.
    def protocol_headers(operation, uri)
      sent = { "authorization" => "Bearer #{access_token}" }
      sent[Headers::WOPI_OVERRIDE] = operation.override if operation.overridden?
      sent[Headers::WOPI_APP_ENDPOINT] = @app_endpoint unless @app_endpoint.nil?

      return sent if @proof_key.nil?

      stamp = Proof.timestamp

      sent.merge(
        Headers::WOPI_TIME_STAMP => stamp.to_s,
        Headers::WOPI_PROOF => Proof.sign(@proof_key, access_token: access_token, url: uri.to_s, timestamp: stamp)
      )
    end
  end
end
