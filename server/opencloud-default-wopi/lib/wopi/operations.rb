# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.
# Do not edit here: change it there and copy the file across.

require_relative "operation"

module Wopi
  # Every operation [MS-WOPI] section 3.3.5 defines, keyed by name.
  #
  # 23 of the 27 are
  # multiplexed through a POST on the resource and told apart only by
  # X-WOPI-Override, so OVERRIDES is the index a server-side dispatcher wants
  # and OPERATIONS the one a client wants.
  OPERATIONS = {
    "AddActivities" => Operation.new(
      name: "AddActivities",
      section: "3.3.5.1.1",
      summary: "Sends activities about the file to the server.<1>",
      verb: "POST",
      path: "/files/<id>/activities",
      override: "ADD_ACTIVITIES",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"ADD_ACTIVITIES\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 403 => "User unauthorized", 404 => "File unknown", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: "Wopi::Bodies::AddActivitiesRequest",
      response_body: "Wopi::Bodies::AddActivitiesResponse"
    ).freeze,
    "CheckFileInfo" => Operation.new(
      name: "CheckFileInfo",
      section: "3.3.5.1.2",
      summary: "Return information about the file and permissions that the current user has relative to that file.",
      verb: "GET",
      path: "/files/<id>",
      override: nil,
      request_headers: [
        { name: "X-WOPI-SessionContext", required: false, value: "" },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User Unauthorized", 500 => "Server error" }.freeze,
      request_body: nil,
      response_body: "Wopi::Bodies::CheckFileInfoResponse"
    ).freeze,
    "CheckPolicy" => Operation.new(
      name: "CheckPolicy",
      section: "3.3.5.1.3",
      summary: "Checks the policy on a file.<70>",
      verb: "POST",
      path: "/files/<id>",
      override: "CHECK_POLICY",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"CHECK_POLICY\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: "Wopi::Bodies::CheckPolicyRequest",
      response_body: "Wopi::Bodies::CheckPolicyResponse"
    ).freeze,
    "CheckUserAccess" => Operation.new(
      name: "CheckUserAccess",
      section: "3.3.5.1.4",
      summary: "Checks what kind of access one or more users have to the file.<71>",
      verb: "POST",
      path: "/files/<id>",
      override: "CHECK_USER_ACCESS",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"CHECK_USER_ACCESS\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 400 => "Invalid user JSON", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: "Wopi::Bodies::CheckUserAccessRequest",
      response_body: "Wopi::Bodies::CheckUserAccessResponse"
    ).freeze,
    "DeleteFile" => Operation.new(
      name: "DeleteFile",
      section: "3.3.5.1.5",
      summary: "Delete a file.",
      verb: "POST",
      path: "/files/<id>",
      override: "DELETE",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"DELETE\"." },
      ],
      response_headers: [
        { name: "X-WOPI-Lock", required: false, value: "A string." },
      ],
      status_codes: { 200 => "Success", 404 => "File unknown/User unauthorized", 409 => "Lock mismatch/locked by another interface", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "ExecuteCellStorageRelativeRequest" => Operation.new(
      name: "ExecuteCellStorageRelativeRequest",
      section: "3.3.5.1.6",
      summary: "Make a change or create a new file in a location relative to the current file or folder using the standards defined by [MS-FSSHTTP].",
      verb: "POST",
      path: "/files/<id>",
      override: "COBALT",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"COBALT\"." },
        { name: "X-WOPI-Size", required: false, value: "An integer." },
        { name: "X-WOPI-RelativeTarget", required: false, value: "A string." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "ExecuteCellStorageRequest" => Operation.new(
      name: "ExecuteCellStorageRequest",
      section: "3.3.5.1.7",
      summary: "Make a change to a file using the standards defined by [MS-FSSHTTP].",
      verb: "POST",
      path: "/files/<id>",
      override: "COBALT",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"COBALT\"." },
        { name: "X-WOPI-Size", required: false, value: "An integer." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "GetActivities" => Operation.new(
      name: "GetActivities",
      section: "3.3.5.1.8",
      summary: "Queries activities about the file from the WOPI server. <72>",
      verb: "POST",
      path: "/files/<id>/activities",
      override: "GET_ACTIVITIES",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"GET_ACTIVITIES\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 403 => "User unauthorized", 404 => "File unknown", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: "Wopi::Bodies::GetActivitiesRequest",
      response_body: "Wopi::Bodies::GetActivitiesResponse"
    ).freeze,
    "GetFileUserValue" => Operation.new(
      name: "GetFileUserValue",
      section: "3.3.5.1.9",
      summary: "Queries file and user specific values from the WOPI server.<73>",
      verb: "POST",
      path: "/files/<id>",
      override: "GET_FILE_USER_VALUE",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"GET_FILE_USER_VALUE\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 400 => "Specified key is illegal", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: "Wopi::Bodies::GetFileUserValueRequest",
      response_body: "Wopi::Bodies::GetFileUserValueResponse"
    ).freeze,
    "GetLock" => Operation.new(
      name: "GetLock",
      section: "3.3.5.1.10",
      summary: "Retrieve a lock for editing a file.<74>",
      verb: "POST",
      path: "/files/<id>",
      override: "GET_LOCK",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"GET_LOCK\"." },
      ],
      response_headers: [
        { name: "X-WOPI-Lock", required: false, value: "A string." },
        { name: "X-WOPI-LockFailureReason", required: false, value: "A string." },
        { name: "X-WOPI-LockedByOtherInterface", required: false, value: "The string \"true\"." },
      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 409 => "Lock mismatch/locked by another interface; an X-WOPI-Lock response header containing the value of the current lock on the file MUST be included when using this response code", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "GetRestrictedLink" => Operation.new(
      name: "GetRestrictedLink",
      section: "3.3.5.1.11",
      summary: "Gets a link to a file through which a user is able to operate on a file in a limited way. For example, a user might be allowed to change a file in the course of filling out a form while not having permission to freely edit the file.",
      verb: "POST",
      path: "/files/<id>",
      override: "GET_RESTRICTED_LINK",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"GET_RESTRICTED_LINK\"." },
        { name: "X-WOPI-RestrictedLink", required: true, value: "A string that is a valid value for a restricted link type. For example, \"FORMS\"." },
      ],
      response_headers: [
        { name: "X-WOPI-RestrictedUseLink", required: true, value: "A string that is a valid URL." },
      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "GetShareUrl" => Operation.new(
      name: "GetShareUrl",
      section: "3.3.5.1.12",
      summary: "Gets a URI to the file that is suitable for sharing with other users.<75>",
      verb: "POST",
      path: "/files/<id>",
      override: "GET_SHARE_URL",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"GET_SHARE_URL\"." },
        { name: "X-WOPI-UrlType", required: true, value: "A string." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: "Wopi::Bodies::GetShareUrlResponse"
    ).freeze,
    "GrantUserAccess" => Operation.new(
      name: "GrantUserAccess",
      section: "3.3.5.1.13",
      summary: "Requests that one or more users be granted a particular type of access to the file.<76>",
      verb: "POST",
      path: "/files/<id>",
      override: "GRANT_USER_ACCESS",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"GRANT_USER_ACCESS\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 400 => "Invalid user JSON", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: "Wopi::Bodies::GrantUserAccessRequest",
      response_body: "Wopi::Bodies::GrantUserAccessResponse"
    ).freeze,
    "Lock" => Operation.new(
      name: "Lock",
      section: "3.3.5.1.14",
      summary: "Take a lock for editing a file.",
      verb: "POST",
      path: "/files/<id>",
      override: "LOCK",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"LOCK\"." },
        { name: "X-WOPI-Lock", required: true, value: "A string." },
      ],
      response_headers: [
        { name: "X-WOPI-Lock", required: false, value: "A string." },
        { name: "X-WOPI-LockFailureReason", required: false, value: "A string." },
        { name: "X-WOPI-LockedByOtherInterface", required: false, value: "The string \"true\"." },
        { name: "X-WOPI-ItemVersion", required: false, value: "A string." },
      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 409 => "Lock mismatch/locked by another interface", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "PutRelativeFile" => Operation.new(
      name: "PutRelativeFile",
      section: "3.3.5.1.15",
      summary: "Create a new file on the WOPI server based on the current file.",
      verb: "POST",
      path: "/files/<id>",
      override: "PUT_RELATIVE",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"PUT_RELATIVE\"." },
        { name: "X-WOPI-SuggestedTarget", required: false, value: "A string that is a file extension or a full file name." },
        { name: "X-WOPI-RelativeTarget", required: false, value: "A string that is a full file name." },
        { name: "X-WOPI-OverwriteRelativeTarget", required: false, value: "A Boolean value." },
        { name: "X-WOPI-Size", required: false, value: "An integer." },
      ],
      response_headers: [
        { name: "X-WOPI-ValidRelativeTarget", required: false, value: "A string." },
      ],
      status_codes: { 200 => "Success", 400 => "Specified name is illegal", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 409 => "Target file already exists or the file is locked", 413 => "File is too large. The maximum size is implementation-specific", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: "Wopi::Bodies::PutRelativeFileResponse"
    ).freeze,
    "PutUserInfo" => Operation.new(
      name: "PutUserInfo",
      section: "3.3.5.1.16",
      summary: "Stores user information on the WOPI server.<78>",
      verb: "POST",
      path: "/files/<id>",
      override: "PUT_USER_INFO",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"PUT_USER_INFO\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "ReadSecureStore" => Operation.new(
      name: "ReadSecureStore",
      section: "3.3.5.1.17",
      summary: "Access the WOPI server's implementation of a secure store as specified in [MS-SSWPS]<79>. Note that the WOPI client is not required to implement [MS-SSWPS]. However, an understanding of the protocol and the acquisition of information that is part of the protocol is required to use ReadSecureStore.",
      verb: "POST",
      path: "/files/<id>",
      override: "READ_SECURE_STORE",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"READ_SECURE_STORE\"." },
        { name: "X-WOPI-ApplicationId", required: false, value: "The value of the Application ID." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: "Wopi::Bodies::ReadSecureStoreResponse"
    ).freeze,
    "RefreshLock" => Operation.new(
      name: "RefreshLock",
      section: "3.3.5.1.18",
      summary: "Refresh an existing lock for modifying a file.",
      verb: "POST",
      path: "/files/<id>",
      override: "REFRESH_LOCK",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"REFRESH_LOCK\"." },
        { name: "X-WOPI-Lock", required: true, value: "The string provided by the WOPI client through Lock (see section 3.3.5.1.14)." },
      ],
      response_headers: [
        { name: "X-WOPI-Lock", required: false, value: "A string." },
        { name: "X-WOPI-LockedByOtherInterface", required: false, value: "The string \"true\"." },
        { name: "X-WOPI-LockFailureReason", required: false, value: "A string." },
      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 409 => "Lock mismatch/locked by another interface", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "RenameFile" => Operation.new(
      name: "RenameFile",
      section: "3.3.5.1.19",
      summary: "Renames a file.<80>",
      verb: "POST",
      path: "/files/<id>",
      override: "RENAME_FILE",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"RENAME_FILE\"." },
        { name: "X-WOPI-Lock", required: true, value: "The string provided by the WOPI client through Lock (see section 3.3.5.1.14)." },
        { name: "X-WOPI-RequestedName", required: true, value: "A string." },
      ],
      response_headers: [
        { name: "X-WOPI-InvalidFileNameError", required: false, value: "A string." },
        { name: "X-WOPI-Lock", required: false, value: "A string." },
      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 400 => "Specified name is illegal", 403 => "User unauthorized", 404 => "File unknown", 409 => "Lock mismatch/locked by another interface", 500 => "Server error", 501 => "Unsupported file type" }.freeze,
      request_body: nil,
      response_body: "Wopi::Bodies::RenameFileResponse"
    ).freeze,
    "RevokeRestrictedLink" => Operation.new(
      name: "RevokeRestrictedLink",
      section: "3.3.5.1.20",
      summary: "Revokes all links to a file through which a number of users are able to operate on a file in a limited way. For example, users might be allowed to change a file in the course of filling out a form while not having permission to freely edit the file. This operation will render all links of that type invalid.",
      verb: "POST",
      path: "/files/<id>",
      override: "REVOKE_RESTRICTED_LINK",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"REVOKE_RESTRICTED_LINK\"." },
        { name: "X-WOPI-RestrictedLink", required: false, value: "A string that is a valid value for a restricted link type. For example, \"FORMS\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "SetFileUserValue" => Operation.new(
      name: "SetFileUserValue",
      section: "3.3.5.1.21",
      summary: "Sets file and user specific values from the WOPI server. <81>",
      verb: "POST",
      path: "/files/<id>",
      override: "SET_FILE_USER_VALUE",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"SET_FILE_USER_VALUE\"." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 400 => "Specified key or value is illegal", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: "Wopi::Bodies::SetFileUserValueRequest",
      response_body: nil
    ).freeze,
    "Unlock" => Operation.new(
      name: "Unlock",
      section: "3.3.5.1.22",
      summary: "Release a lock for editing a file.",
      verb: "POST",
      path: "/files/<id>",
      override: "UNLOCK",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"UNLOCK\"." },
        { name: "X-WOPI-Lock", required: true, value: "The string provided by the WOPI client through Lock (see section 3.3.5.1.14)." },
      ],
      response_headers: [
        { name: "X-WOPI-Lock", required: false, value: "A string." },
        { name: "X-WOPI-LockedByOtherInterface", required: false, value: "The string \"true\"." },
        { name: "X-WOPI-LockFailureReason", required: false, value: "A string." },
        { name: "X-WOPI-ItemVersion", required: false, value: "A string." },
      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 409 => "Lock mismatch/locked by another interface", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "UnlockAndRelock" => Operation.new(
      name: "UnlockAndRelock",
      section: "3.3.5.1.23",
      summary: "Release and retake a lock for editing a file. This MUST be an atomic operation.",
      verb: "POST",
      path: "/files/<id>",
      override: "LOCK",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"LOCK\"." },
        { name: "X-WOPI-Lock", required: true, value: "A string." },
        { name: "X-WOPI-OldLock", required: true, value: "The string provided by the WOPI client through Lock (see section 3.3.5.1.14)." },
      ],
      response_headers: [
        { name: "X-WOPI-Lock", required: false, value: "A string." },
        { name: "X-WOPI-LockFailureReason", required: false, value: "A string." },
        { name: "X-WOPI-LockedByOtherInterface", required: false, value: "The string \"true\"." },
      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 409 => "Lock mismatch/locked by another interface", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "CheckFolderInfo" => Operation.new(
      name: "CheckFolderInfo",
      section: "3.3.5.2.1",
      summary: "Return information about the folder and permissions that the current user has relative to that file.",
      verb: "GET",
      path: "/folders/<id>",
      override: nil,
      request_headers: [
        { name: "X-WOPI-SessionContext", required: false, value: "" },
      ],
      response_headers: [

      ],
      status_codes: {  }.freeze,
      request_body: nil,
      response_body: "Wopi::Bodies::CheckFolderInfoResponse"
    ).freeze,
    "GetFile" => Operation.new(
      name: "GetFile",
      section: "3.3.5.3.1",
      summary: "Get a file.",
      verb: "GET",
      path: "/files/<id>/contents",
      override: nil,
      request_headers: [
        { name: "X-WOPI-MaxExpectedSize", required: false, value: "An integer." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 500 => "Server error" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "PutFile" => Operation.new(
      name: "PutFile",
      section: "3.3.5.3.2",
      summary: "Update a file on the WOPI server.",
      verb: "POST",
      path: "/files/<id>/contents",
      override: "PUT",
      request_headers: [
        { name: "X-WOPI-Override", required: true, value: "The string \"PUT\"." },
        { name: "X-WOPI-Lock", required: true, value: "The string provided by the WOPI client through Lock (see section 3.3.5.1.14)." },
      ],
      response_headers: [
        { name: "X-WOPI-Lock", required: false, value: "A string." },
        { name: "X-WOPI-ItemVersion", required: false, value: "A string." },
      ],
      status_codes: { 200 => "Success", 401 => "Token is invalid", 404 => "File unknown/User unauthorized", 409 => "Lock mismatch/locked by another interface", 413 => "File is too large. The maximum file size is implementation-specific", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: nil
    ).freeze,
    "EnumerateChildren" => Operation.new(
      name: "EnumerateChildren",
      section: "3.3.5.4.1",
      summary: "The EnumerateChildren method returns the contents of a folder on the WOPI server.",
      verb: "GET",
      path: "/folders/<id>/children",
      override: nil,
      request_headers: [
        { name: "X-WOPI-RelativeTarget", required: false, value: "A string that is a full file path and file name." },
      ],
      response_headers: [

      ],
      status_codes: { 200 => "Success", 404 => "Folder unknown/User unauthorized", 500 => "Server error", 501 => "Unsupported" }.freeze,
      request_body: nil,
      response_body: "Wopi::Bodies::EnumerateChildrenResponse"
    ).freeze,
  }.freeze

  # X-WOPI-Override value => the operations that use it. UnlockAndRelock
  # shares LOCK with Lock, distinguished by X-WOPI-OldLock being present, so
  # the values are lists and not single operations.
  OVERRIDES = OPERATIONS.values.select(&:overridden?).group_by(&:override).freeze

  # The four resources the operations hang off, as section 3.3.5 lists them.
  RESOURCES = OPERATIONS.values.map(&:path).uniq.freeze
end
