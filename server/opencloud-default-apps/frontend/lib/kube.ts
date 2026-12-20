import type { ComponentProps } from "react"

import type { Badge } from "@/components/reui/badge"


export type VmRow = {
  name: string
  namespace: string
  org: string
  status: string
  ready: boolean
  node: string
  ip: string
  vcpu: number
  ram: string
  created: string
}

export type VmCondition = {
  type: string
  status: string
  reason: string
  message: string
  last_transition: string
}

export type VmDetail = VmRow & {
  uid: string
  run_strategy: string
  phase: string
  conditions: VmCondition[]
  volumes: { name: string; source: string }[]
  service: { name: string; cluster_ip: string; ports: { name: string; port: number }[] } | null
}

export type WorkflowRow = {
  name: string
  namespace: string
  status: string
  template: string
  progress: string
  duration: string
  message: string
  started: string
  created: string
}

export type WorkflowNode = {
  id: string
  name: string
  template: string
  phase: string
  message: string
  started: string
  finished: string
  duration: string
}

export type WorkflowDetail = WorkflowRow & {
  uid: string
  nodes: WorkflowNode[]
}

export type WorkflowTemplateRow = {
  name: string
  namespace: string
  entrypoint: string
  steps: number
  created: string
}

export type WorkflowTemplateDetail = Omit<WorkflowTemplateRow, "steps"> & {
  uid: string
  steps: { name: string; kind: string; image: string }[]
}

export type WorkspaceRow = {
  name: string
  namespace: string
  paused: boolean
  reconcile: string
  provider_config: string
  source: string
  checksum: string
  outputs: number
  synced: string
  ready: string
  message: string
  synced_at: string
  created: string
}

export type WorkspaceVarFile = { source: string; format: string; from: string }
export type WorkspaceEnvVar = { name: string; from: string; ref: boolean }

export type WorkspaceProviderConfig = {
  name: string
  plugin_cache: boolean | null
  configuration: string
  credentials: { filename: string; source: string; from: string | null }[]
  missing?: boolean
}

export type WorkspaceDetail = Omit<WorkspaceRow, "outputs"> & {
  uid: string
  generation: number
  deletion_policy: string
  management_policies: string[]
  connection_secret: { namespace: string; name: string } | null

  entrypoint: string
  inline_format: string
  remote_pull_policy: string
  remote_source: string
  cli_logging: boolean

  init_args: string[]
  plan_args: string[]
  apply_args: string[]
  destroy_args: string[]

  var_files: WorkspaceVarFile[]
  varmap: string
  vars: { key: string; value: string }[]
  env: WorkspaceEnvVar[]

  conditions: VmCondition[]
  outputs: { name: string; value: string }[]
  module_hcl: string

  provider_config: WorkspaceProviderConfig | null
  poll_interval: string
}

export type KubeEvent = {
  type: string
  reason: string
  message: string
  count: number
  object_kind: string
  object_name: string
  first_seen: string
  last_seen: string
}

type BadgeVariant = ComponentProps<typeof Badge>["variant"]

export const statusVariant = (status: string): BadgeVariant => {
  if (status === "OK") return "success-light"
  if (status === "DEGRADED") return "destructive-light"
  if (status === "Succeeded") return "success-light"
  if (status === "Omitted" || status === "Skipped") return "secondary"
  if (status === "Running") return "success-light"
  if (status === "Synced" || status === "Available") return "success-light"
  if (status === "Unavailable") return "destructive-light"
  if (status === "Stopped") return "secondary"
  if (status === "Healthy" || status === "Completed" || status === "Applied") return "success-light"
  if (status === "Pending" || status === "Suspended") return "secondary"
  if (/failed|error|crashloop/i.test(status)) return "destructive-light"
  if (!status) return "outline"
  return "warning-light"
}

export const eventVariant = (type: string): BadgeVariant =>
  type === "Warning" ? "warning-light" : "secondary"

export const age = (iso: string): string => {
  if (!iso) return ""
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return `${Math.floor(seconds)}s`
  if (seconds < 3_600) return `${Math.floor(seconds / 60)}m`
  if (seconds < 172_800) return `${Math.floor(seconds / 3_600)}h`
  return `${Math.floor(seconds / 86_400)}d`
}
