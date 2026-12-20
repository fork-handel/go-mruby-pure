
type Method = "get" | "post" | "put" | "patch" | "delete"
type QueryParams = Record<string, string | number | boolean | null | undefined>
type Route = { url: string; method: Method }

const buildUrl = (
  path: string,
  params: QueryParams,
  dynamics: string[],
): string => {
  const url = path
    .replace(/:([a-zA-Z_]+)/g, (match, name) => {
      const value = params[name]
      if (value === undefined || value === null) {
        throw new Error(`${path}: missing param "${name}"`)
      }
      return encodeURIComponent(String(value))
    })
    .replace("*", String(params.splat ?? ""))

  const query = Object.entries(params)
    .filter(
      ([key, value]) =>
        !dynamics.includes(key) && value !== undefined && value !== null,
    )
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join("&")

  return query ? `${url}?${query}` : url
}

export const rootPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/", params, []),
  method,
})

export const notFoundPath = (
  params: { splat: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/*", params, ["splat"]),
  method,
})

export const wellKnownOpenidConfigurationPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/.well-known/openid-configuration", params, []),
  method,
})

export const metacontrollerDkimPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/_metacontroller/dkim", params, []),
  method,
})

export const metacontrollerSyncPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/_metacontroller/sync", params, []),
  method,
})

export const adminPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/", params, []),
  method,
})

export const adminApiKubeNamespacesPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/api/kube/namespaces", params, []),
  method,
})

export const adminApiKubeResourcePath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/api/kube/resource", params, []),
  method,
})

export const adminApiKubeResourcesPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/api/kube/resources", params, []),
  method,
})

export const adminApiKubeLogsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/api/kube/logs", params, []),
  method,
})

export const adminApiKubePulsesPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/api/kube/pulses", params, []),
  method,
})

export const adminApiKubeShellPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/api/kube/shell", params, []),
  method,
})

export const adminClusterPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster", params, []),
  method,
})

export const adminClusterFavouritePath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/favourite", params, []),
  method,
})

export const adminClusterSyncPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/sync", params, []),
  method,
})

export const adminClusterPortforwardsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/portforwards", params, []),
  method,
})

export const adminClusterPulsesPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/pulses", params, []),
  method,
})

export const adminClusterScansPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/scans", params, []),
  method,
})

export const adminClusterScansScanPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/scans/scan", params, []),
  method,
})

export const adminClusterWorkloadsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/workloads", params, []),
  method,
})

export const adminClusterNamePath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name", params, ["name"]),
  method,
})

export const adminClusterNameContainersPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/containers", params, ["name"]),
  method,
})

export const adminClusterNameEditPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/edit", params, ["name"]),
  method,
})

export const adminClusterNameLogsPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/logs", params, ["name"]),
  method,
})

export const adminClusterNameScanPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/scan", params, ["name"]),
  method,
})

export const adminClusterNameShellPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/shell", params, ["name"]),
  method,
})

export const adminClusterNameXrayPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/xray", params, ["name"]),
  method,
})

export const adminClusterNameYamlPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/yaml", params, ["name"]),
  method,
})

export const adminClusterNameCordonPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/cordon", params, ["name"]),
  method,
})

export const adminClusterNameDeletePath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/delete", params, ["name"]),
  method,
})

export const adminClusterNameDrainPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/drain", params, ["name"]),
  method,
})

export const adminClusterNameImagePath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/image", params, ["name"]),
  method,
})

export const adminClusterNameKillPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/kill", params, ["name"]),
  method,
})

export const adminClusterNameRestartPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/restart", params, ["name"]),
  method,
})

export const adminClusterNameRollbackPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/rollback", params, ["name"]),
  method,
})

export const adminClusterNameScalePath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/scale", params, ["name"]),
  method,
})

export const adminClusterNameSuspendPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/suspend", params, ["name"]),
  method,
})

export const adminClusterNameTriggerPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/trigger", params, ["name"]),
  method,
})

export const adminClusterNameUncordonPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/uncordon", params, ["name"]),
  method,
})

export const adminClusterNameStepsPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/steps", params, ["name"]),
  method,
})

export const adminClusterNameTofuPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/tofu", params, ["name"]),
  method,
})

export const adminClusterNameUsedbyPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/usedby", params, ["name"]),
  method,
})

export const adminClusterNameVmPath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/cluster/:name/vm", params, ["name"]),
  method,
})

export const adminClusterNameSubmitPath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/submit", params, ["name"]),
  method,
})

export const adminClusterNamePausePath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/pause", params, ["name"]),
  method,
})

export const adminClusterNameResumePath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/cluster/:name/resume", params, ["name"]),
  method,
})

export const adminMailPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/mail", params, []),
  method,
})

export const adminMailClearPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/mail/clear", params, []),
  method,
})

export const adminMailMessagesPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/mail/messages", params, []),
  method,
})

export const adminMailTemplatesPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/mail/templates", params, []),
  method,
})

export const adminMailTemplatePath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/mail/templates/:name", params, ["name"]),
  method,
})

export const adminOperatonPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton", params, []),
  method,
})

export const adminOperatonAuthorizationsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/authorizations", params, []),
  method,
})

export const adminOperatonBatchesPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/batches", params, []),
  method,
})

export const adminOperatonBatchPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/batches/:id", params, ["id"]),
  method,
})

export const adminOperatonBatchDeletePath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/batches/:id/delete", params, ["id"]),
  method,
})

export const adminOperatonBatchSuspendedPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/batches/:id/suspended", params, ["id"]),
  method,
})

export const adminOperatonDecisionsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/decisions", params, []),
  method,
})

export const adminOperatonDecisionPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/decisions/:id", params, ["id"]),
  method,
})

export const adminOperatonDeploymentsPath = (
  params: QueryParams = {},
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/operaton/deployments", params, []),
  method,
})

export const adminOperatonDeploymentPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/deployments/:id", params, ["id"]),
  method,
})

export const adminOperatonDeploymentDeletePath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/deployments/:id/delete", params, ["id"]),
  method,
})

export const adminOperatonGroupsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/groups", params, []),
  method,
})

export const adminOperatonGroupPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/groups/:id", params, ["id"]),
  method,
})

export const adminOperatonInstancePath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/instances/:id", params, ["id"]),
  method,
})

export const adminOperatonInstanceCancelPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/instances/:id/cancel", params, ["id"]),
  method,
})

export const adminOperatonInstanceJobRetryPath = (
  params: { id: string | number; job: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/instances/:id/jobs/:job/retry", params, ["id", "job"]),
  method,
})

export const adminOperatonInstanceModifyPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/instances/:id/modify", params, ["id"]),
  method,
})

export const adminOperatonInstanceSuspendedPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/instances/:id/suspended", params, ["id"]),
  method,
})

export const adminOperatonInstanceVariablesPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/instances/:id/variables", params, ["id"]),
  method,
})

export const adminOperatonMigrationsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/migrations", params, []),
  method,
})

export const adminOperatonMigrationsRunPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/migrations/run", params, []),
  method,
})

export const adminOperatonProcessesPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/processes", params, []),
  method,
})

export const adminOperatonProcessPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/processes/:id", params, ["id"]),
  method,
})

export const adminOperatonProcessDeletePath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/processes/:id/delete", params, ["id"]),
  method,
})

export const adminOperatonProcessStartPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/processes/:id/start", params, ["id"]),
  method,
})

export const adminOperatonProcessSuspendedPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/processes/:id/suspended", params, ["id"]),
  method,
})

export const adminOperatonSystemPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/system", params, []),
  method,
})

export const adminOperatonTasksPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/tasks", params, []),
  method,
})

export const adminOperatonTaskPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/tasks/:id", params, ["id"]),
  method,
})

export const adminOperatonTaskAssigneePath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/tasks/:id/assignee", params, ["id"]),
  method,
})

export const adminOperatonTaskClaimPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/tasks/:id/claim", params, ["id"]),
  method,
})

export const adminOperatonTaskCommentPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/tasks/:id/comment", params, ["id"]),
  method,
})

export const adminOperatonTaskDatesPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/tasks/:id/dates", params, ["id"]),
  method,
})

export const adminOperatonTaskSubmitPath = (
  params: { id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/operaton/tasks/:id/submit", params, ["id"]),
  method,
})

export const adminOperatonTenantsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/tenants", params, []),
  method,
})

export const adminOperatonTenantPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/tenants/:id", params, ["id"]),
  method,
})

export const adminOperatonUsersPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/users", params, []),
  method,
})

export const adminOperatonUserPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/operaton/users/:id", params, ["id"]),
  method,
})

export const adminTablePath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/table", params, []),
  method,
})

export const adminTableNamePath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/table/:name", params, ["name"]),
  method,
})

export const adminTableDeletePath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/table/:name/delete", params, ["name"]),
  method,
})

export const adminTableUpdatePath = (
  params: { name: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/table/:name/update", params, ["name"]),
  method,
})

export const appsInstalledPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/apps/installed", params, []),
  method,
})

export const appsMinePath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/apps/mine", params, []),
  method,
})

export const appsStorePath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/apps/store", params, []),
  method,
})

export const authCallbackPath = (
  params: { provider: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/auth/:provider/callback", params, ["provider"]),
  method,
})

export const authFailurePath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/auth/failure", params, []),
  method,
})

export const authGoogleOneTapPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/auth/google/one-tap", params, []),
  method,
})

export const googleSignInPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/auth/google_oauth2", params, []),
  method,
})

export const authGoogleOauth2CallbackPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/auth/google_oauth2/callback", params, []),
  method,
})

export const createSessionPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/auth/identity/callback", params, []),
  method,
})

export const createUserPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/auth/identity/register", params, []),
  method,
})

export const checkEmailPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/check-email", params, []),
  method,
})

export const devSeedPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/dev/seed", params, []),
  method,
})

export const devSeedAccountPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/dev/seed/account", params, []),
  method,
})

export const devSeedOrganizationPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/dev/seed/organization", params, []),
  method,
})

export const devSignInPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/dev/sign-in", params, []),
  method,
})

export const docsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/docs", params, []),
  method,
})

export const invitationPath = (
  params: { token: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/invitations/:token", params, ["token"]),
  method,
})

export const invitationAcceptPath = (
  params: { token: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/invitations/:token/accept", params, ["token"]),
  method,
})

export const loginPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/login", params, []),
  method,
})

export const organizationsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations", params, []),
  method,
})

export const organizationPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug", params, ["slug"]),
  method,
})

export const organizationBillingPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/billing", params, ["slug"]),
  method,
})

export const organizationBillingCheckoutPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/billing/checkout", params, ["slug"]),
  method,
})

export const organizationBillingPlanPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/billing/plan", params, ["slug"]),
  method,
})

export const organizationBillingPortalPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/billing/portal", params, ["slug"]),
  method,
})

export const organizationBillingSuccessPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/billing/success", params, ["slug"]),
  method,
})

export const organizationCustomDataPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/custom-data", params, ["slug"]),
  method,
})

export const organizationCustomDatumPath = (
  params: { slug: string | number; id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/custom-data/:id", params, ["slug", "id"]),
  method,
})

export const organizationCustomDatumDeletePath = (
  params: { slug: string | number; id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/custom-data/:id/delete", params, ["slug", "id"]),
  method,
})

export const organizationDomainPath = (
  params: { slug: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/domain", params, ["slug"]),
  method,
})

export const organizationGroupsPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/groups", params, ["slug"]),
  method,
})

export const organizationGroupPath = (
  params: { slug: string | number; group: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/groups/:group", params, ["slug", "group"]),
  method,
})

export const organizationGroupDeletePath = (
  params: { slug: string | number; group: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/groups/:group/delete", params, ["slug", "group"]),
  method,
})

export const organizationGroupMembersPath = (
  params: { slug: string | number; group: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/groups/:group/members", params, ["slug", "group"]),
  method,
})

export const organizationGroupMemberDeletePath = (
  params: { slug: string | number; group: string | number; uid: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/groups/:group/members/:uid/delete", params, ["slug", "group", "uid"]),
  method,
})

export const newOrganizationGroupsPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/groups/new", params, ["slug"]),
  method,
})

export const organizationLogoRemovePath = (
  params: { slug: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/logo/remove", params, ["slug"]),
  method,
})

export const organizationRebootPath = (
  params: { slug: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/reboot", params, ["slug"]),
  method,
})

export const organizationUsersPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/users", params, ["slug"]),
  method,
})

export const organizationUserPath = (
  params: { slug: string | number; uid: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/users/:uid", params, ["slug", "uid"]),
  method,
})

export const organizationUserDeletePath = (
  params: { slug: string | number; uid: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/users/:uid/delete", params, ["slug", "uid"]),
  method,
})

export const organizationUserDisablePath = (
  params: { slug: string | number; uid: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/users/:uid/disable", params, ["slug", "uid"]),
  method,
})

export const organizationUserPasswordPath = (
  params: { slug: string | number; uid: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/organizations/:slug/users/:uid/password", params, ["slug", "uid"]),
  method,
})

export const newOrganizationUsersPath = (
  params: { slug: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/:slug/users/new", params, ["slug"]),
  method,
})

export const organizationsFirstOrganizationWizardPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/first-organization-wizard", params, []),
  method,
})

export const organizationsFirstOrganizationWizardStep1Path = (
  params: QueryParams = {},
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/first-organization-wizard/step-1", params, []),
  method,
})

export const organizationsFirstOrganizationWizardStep2Path = (
  params: QueryParams = {},
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/organizations/first-organization-wizard/step-2", params, []),
  method,
})

export const organizationsFirstOrganizationWizardStep3Path = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/first-organization-wizard/step-3", params, []),
  method,
})

export const organizationsFirstOrganizationWizardStep3CheckoutPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/first-organization-wizard/step-3/checkout", params, []),
  method,
})

export const organizationsFirstOrganizationWizardStep4Path = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/organizations/first-organization-wizard/step-4", params, []),
  method,
})

export const polarPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/polar", params, []),
  method,
})

export const pricingPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/pricing", params, []),
  method,
})

export const sessionPath = (
  params: QueryParams = {},
  method: "delete" = "delete",
): Route => ({
  url: buildUrl("/session", params, []),
  method,
})

export const settingsPath = (
  params: QueryParams = {},
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/settings", params, []),
  method,
})

export const settingsAvatarRemovePath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/settings/avatar/remove", params, []),
  method,
})

export const settingsEmailPath = (
  params: QueryParams = {},
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/settings/email", params, []),
  method,
})

export const settingsEmailTokenPath = (
  params: { token: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/settings/email/:token", params, ["token"]),
  method,
})

export const settingsEmailCancelPath = (
  params: QueryParams = {},
  method: "post" = "post",
): Route => ({
  url: buildUrl("/settings/email/cancel", params, []),
  method,
})

export const settingsPasswordPath = (
  params: QueryParams = {},
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/settings/password", params, []),
  method,
})

export const signupPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/signup", params, []),
  method,
})

export const teamsPath = (
  params: QueryParams = {},
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/teams", params, []),
  method,
})

export const teamPath = (
  params: { team: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/teams/:team", params, ["team"]),
  method,
})

export const teamOnboardingPath = (
  params: { team: string | number; id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/teams/:team/onboarding/:id", params, ["team", "id"]),
  method,
})

export const teamOrganizationsPath = (
  params: { team: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/teams/:team/organizations", params, ["team"]),
  method,
})

export const newTeamOrganizationsPath = (
  params: { team: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/teams/:team/organizations/new", params, ["team"]),
  method,
})

export const teamSettingsPath = (
  params: { team: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/teams/:team/settings", params, ["team"]),
  method,
})

export const teamSettingsApiKeysPath = (
  params: { team: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/teams/:team/settings/api-keys", params, ["team"]),
  method,
})

export const teamSettingsApiKeyPath = (
  params: { team: string | number; id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/teams/:team/settings/api-keys/:id", params, ["team", "id"]),
  method,
})

export const teamSettingsApiKeyRevokePath = (
  params: { team: string | number; id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/teams/:team/settings/api-keys/:id/revoke", params, ["team", "id"]),
  method,
})

export const newTeamSettingsApiKeysPath = (
  params: { team: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/teams/:team/settings/api-keys/new", params, ["team"]),
  method,
})

export const teamSettingsLogoRemovePath = (
  params: { team: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/teams/:team/settings/logo/remove", params, ["team"]),
  method,
})

export const teamSettingsMembersPath = (
  params: { team: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/teams/:team/settings/members", params, ["team"]),
  method,
})

export const teamSettingsMemberPath = (
  params: { team: string | number; account: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/teams/:team/settings/members/:account", params, ["team", "account"]),
  method,
})

export const teamSettingsMemberDeletePath = (
  params: { team: string | number; account: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/teams/:team/settings/members/:account/delete", params, ["team", "account"]),
  method,
})

export const teamSettingsMemberRolePath = (
  params: { team: string | number; account: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/teams/:team/settings/members/:account/role", params, ["team", "account"]),
  method,
})

export const teamSettingsMembersInvitationDeletePath = (
  params: { team: string | number; id: string | number } & QueryParams,
  method: "post" = "post",
): Route => ({
  url: buildUrl("/teams/:team/settings/members/invitations/:id/delete", params, ["team", "id"]),
  method,
})

export const teamSettingsMembersInvitePath = (
  params: { team: string | number } & QueryParams,
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/teams/:team/settings/members/invite", params, ["team"]),
  method,
})

export const newTeamsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/teams/new", params, []),
  method,
})

export const verifyPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/verify", params, []),
  method,
})

export const webhooksPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks", params, []),
  method,
})

export const webhooksActivityPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/activity", params, []),
  method,
})

export const webhooksActivityIdPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/activity/:id", params, ["id"]),
  method,
})

export const webhooksCatalogPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/catalog", params, []),
  method,
})

export const webhooksCatalogNamePath = (
  params: { name: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/catalog/:name", params, ["name"]),
  method,
})

export const webhooksEndpointsPath = (
  params: QueryParams = {},
  method: "get" | "post" = "get",
): Route => ({
  url: buildUrl("/webhooks/endpoints", params, []),
  method,
})

export const webhooksEndpointPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/endpoints/:id", params, ["id"]),
  method,
})

export const newWebhooksEndpointsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/endpoints/new", params, []),
  method,
})

export const webhooksLogsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/logs", params, []),
  method,
})

export const webhooksLogPath = (
  params: { id: string | number } & QueryParams,
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/logs/:id", params, ["id"]),
  method,
})

export const webhooksSettingsPath = (
  params: QueryParams = {},
  method: "get" = "get",
): Route => ({
  url: buildUrl("/webhooks/settings", params, []),
  method,
})
