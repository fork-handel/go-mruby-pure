# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 2.2.1.
# Do not edit here: change it there and copy the file across.

module Wopi
  # The HTTP headers [MS-WOPI] defines.
  module Headers
    AUTHORIZATION = "Authorization"
    WOPI_APP_ENDPOINT = "X-WOPI-AppEndpoint"
    WOPI_APPLICATION_ID = "X-WOPI-ApplicationId"
    WOPI_CLIENT_VERSION = "X-WOPI-ClientVersion"
    WOPI_CORRELATION_ID = "X-WOPI-CorrelationId"
    WOPI_HOST_ENDPOINT = "X-WOPI-HostEndpoint"
    WOPI_INVALID_FILE_NAME_ERROR = "X-WOPI-InvalidFileNameError"
    WOPI_ITEM_VERSION = "X-WOPI-ItemVersion"
    WOPI_LOCK = "X-WOPI-Lock"
    WOPI_LOCK_FAILURE_REASON = "X-WOPI-LockFailureReason"
    WOPI_LOCKED_BY_OTHER_INTERFACE = "X-WOPI-LockedByOtherInterface"
    WOPI_MACHINE_NAME = "X-WOPI-MachineName"
    WOPI_MAX_EXPECTED_SIZE = "X-WOPI-MaxExpectedSize"
    WOPI_OLD_LOCK = "X-WOPI-OldLock"
    WOPI_OVERRIDE = "X-WOPI-Override"
    WOPI_OVERWRITE_RELATIVE_TARGET = "X-WOPI-OverwriteRelativeTarget"
    WOPI_PERF_TRACE = "X-WOPI-PerfTrace"
    WOPI_PERF_TRACE_REQUESTED = "X-WOPI-PerfTraceRequested"
    WOPI_PROOF = "X-WOPI-Proof"
    WOPI_PROOF_OLD = "X-WOPI-ProofOld"
    WOPI_RELATIVE_TARGET = "X-WOPI-RelativeTarget"
    WOPI_REQUESTED_NAME = "X-WOPI-RequestedName"
    WOPI_RESTRICTED_LINK = "X-WOPI-RestrictedLink"
    WOPI_RESTRICTED_USE_LINK = "X-WOPI-RestrictedUseLink"
    WOPI_SERVER_ERROR = "X-WOPI-ServerError"
    WOPI_SERVER_VERSION = "X-WOPI-ServerVersion"
    WOPI_SESSION_CONTEXT = "X-WOPI-SessionContext"
    WOPI_SIZE = "X-WOPI-Size"
    WOPI_SUGGESTED_TARGET = "X-WOPI-SuggestedTarget"
    WOPI_TIME_STAMP = "X-WOPI-TimeStamp"
    WOPI_URL_TYPE = "X-WOPI-UrlType"
    WOPI_USING_RESTRICTED_SCENARIO = "X-WOPI-UsingRestrictedScenario"
    WOPI_VALID_RELATIVE_TARGET = "X-WOPI-ValidRelativeTarget"

    # The headers section 2.2.1 requires on every request.
    REQUIRED = ["Authorization"].freeze

    # The headers section 2.2.1 allows on every request.
    COMMON = ["X-WOPI-AppEndpoint", "X-WOPI-ClientVersion", "X-WOPI-MachineName", "X-WOPI-PerfTraceRequested", "X-WOPI-CorrelationId", "X-WOPI-UsingRestrictedScenario", "X-WOPI-Proof", "X-WOPI-ProofOld", "X-WOPI-TimeStamp", "X-WOPI-HostEndpoint", "X-WOPI-ServerVersion", "X-WOPI-MachineName", "X-WOPI-PerfTrace", "X-WOPI-ServerError"].freeze
  end
end
