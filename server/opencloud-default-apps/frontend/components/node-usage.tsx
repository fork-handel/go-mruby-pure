import { useMemo, useState } from "react"

import IndexTable, { indexColumn } from "@/components/index-table"
import { Badge } from "@/components/reui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Progress } from "@/components/ui/progress"
import { age, statusVariant } from "@/lib/kube"

export type Usage = { total: number; used: number }

export type Cost = {
  cost: number
  idle: number | null
  efficiency: number
}

export type PodCost = {
  cost: number
  efficiency: number
  cpu_used: number
  cpu_req: number
  ram_used: number
  ram_req: number
}

export type Node = {
  name: string
  ready: boolean
  os: string
  kernel: string
  kubelet: string
  started: string
  cpu: Usage
  memory: Usage
  disk: Usage
  pods: Usage
  cost: Cost | null
}

export type Pod = {
  name: string
  namespace: string
  status: string
  ready: string
  restarts: number
  node: string
  ip: string
  created: string
  cost: PodCost | null
}

const bytes = (value: number) => {
  const units = ["B", "KB", "MB", "GB", "TB"]
  let index = 0
  let scaled = value
  while (scaled >= 1024 && index < units.length - 1) {
    scaled /= 1024
    index += 1
  }
  return `${scaled.toFixed(scaled < 10 && index > 0 ? 1 : 0)} ${units[index]}`
}

const money = (value: number | null | undefined) =>
  value === null || value === undefined ? "—" : `$${value.toFixed(2)}`

const ratio = (value: number | null | undefined) =>
  value === null || value === undefined ? "—" : `${(value * 100).toFixed(0)}%`

const cores = (value: number) => (value >= 1 ? value.toFixed(1) : value.toFixed(2))

const percent = (usage: Usage) => (usage.total > 0 ? (usage.used / usage.total) * 100 : 0)

const uptime = (started: string) => {
  if (!started) return "—"
  const seconds = (Date.now() - new Date(started).getTime()) / 1000
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
}

const fields = (node: Node) => [
  node.name,
  node.os,
  node.kernel,
  node.kubelet,
  node.ready ? "ready" : "not ready",
]

const sum = (nodes: Node[], pick: (node: Node) => Usage): Usage => ({
  used: nodes.reduce((run, node) => run + pick(node).used, 0),
  total: nodes.reduce((run, node) => run + pick(node).total, 0),
})

function Total({ label, usage, detail }: { label: string; usage: Usage; detail: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {percent(usage).toFixed(0)}%
        </span>
      </div>
      <Progress value={percent(usage)} />
      <p className="text-muted-foreground text-xs tabular-nums">{detail}</p>
    </div>
  )
}

function Meter({ usage, detail }: { usage: Usage; detail: string }) {
  return (
    <div className="flex flex-col gap-1" title={detail}>
      <span className="text-xs tabular-nums">{percent(usage).toFixed(0)}%</span>
      <Progress value={percent(usage)} className="h-1" />
    </div>
  )
}

export default function NodeUsage({ nodes, pods }: { nodes: Node[]; pods: Pod[] }) {
  const [query, setQuery] = useState("")
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return nodes
    return nodes.filter((node) => fields(node).some((f) => f.toLowerCase().includes(needle)))
  }, [nodes, query])

  const counted = useMemo(
    () => (picked.size === 0 ? visible : visible.filter((node) => picked.has(node.name))),
    [visible, picked],
  )

  const totals = useMemo(
    () => ({
      cpu: sum(counted, (node) => node.cpu),
      memory: sum(counted, (node) => node.memory),
      disk: sum(counted, (node) => node.disk),
      pods: sum(counted, (node) => node.pods),
    }),
    [counted],
  )

  const toggle = (name: string, on: boolean) =>
    setPicked((old) => {
      const next = new Set(old)
      if (on) next.add(name)
      else next.delete(name)
      return next
    })

  const allVisibleChecked = visible.length > 0 && visible.every((node) => picked.has(node.name))

  const running = useMemo(() => {
    const on = new Set(counted.map((node) => node.name))
    return pods.filter((pod) => on.has(pod.node))
  }, [pods, counted])

  const podColumns = useMemo(
    () => [
      indexColumn<Pod>(
        "namespace",
        "Namespace",
        (pod) => <span className="text-muted-foreground text-xs">{pod.namespace}</span>,
        { size: 180, value: (pod) => pod.namespace },
      ),
      indexColumn<Pod>(
        "name",
        "Pod",
        (pod) => <span className="font-mono text-[13px]">{pod.name}</span>,
        { size: 340, value: (pod) => pod.name },
      ),
      indexColumn<Pod>(
        "status",
        "Status",
        (pod) => <Badge variant={statusVariant(pod.status)}>{pod.status}</Badge>,
        { size: 120, value: (pod) => pod.status },
      ),
      indexColumn<Pod>(
        "ready",
        "Ready",
        (pod) => <span className="text-xs tabular-nums">{pod.ready}</span>,
        { size: 80, value: (pod) => pod.ready },
      ),
      indexColumn<Pod>(
        "restarts",
        "Restarts",
        (pod) => <span className="text-xs tabular-nums">{pod.restarts}</span>,
        { size: 90, value: (pod) => pod.restarts },
      ),
      indexColumn<Pod>(
        "node",
        "Node",
        (pod) => <span className="font-mono text-xs">{pod.node}</span>,
        { size: 160, value: (pod) => pod.node },
      ),
      indexColumn<Pod>(
        "cpu",
        "CPU",
        (pod) =>
          pod.cost ? (
            <span className="text-xs tabular-nums">
              {cores(pod.cost.cpu_used)}
              <span className="text-muted-foreground"> / {cores(pod.cost.cpu_req)}</span>
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">—</span>
          ),
        { size: 110, value: (pod) => pod.cost?.cpu_used ?? -1 },
      ),
      indexColumn<Pod>(
        "memory",
        "Memory",
        (pod) =>
          pod.cost ? (
            <span className="text-xs tabular-nums">
              {bytes(pod.cost.ram_used)}
              <span className="text-muted-foreground"> / {bytes(pod.cost.ram_req)}</span>
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">—</span>
          ),
        { size: 140, value: (pod) => pod.cost?.ram_used ?? -1 },
      ),
      indexColumn<Pod>(
        "cost",
        "$/day",
        (pod) => <span className="text-xs tabular-nums">{money(pod.cost?.cost)}</span>,
        { size: 90, value: (pod) => pod.cost?.cost ?? -1 },
      ),
      indexColumn<Pod>(
        "efficiency",
        "Eff",
        (pod) => <span className="text-xs tabular-nums">{ratio(pod.cost?.efficiency)}</span>,
        { size: 70, value: (pod) => pod.cost?.efficiency ?? -1 },
      ),
      indexColumn<Pod>(
        "created",
        "Age",
        (pod) => <span className="text-muted-foreground text-xs">{age(pod.created)}</span>,
        { size: 90, value: (pod) => pod.created },
      ),
    ],
    [],
  )

  const columns = useMemo(
    () => [
      indexColumn<Node>(
        "select",
        "",
        (node) => (
          <Checkbox
            checked={picked.has(node.name)}
            aria-label={`Count ${node.name} in the totals`}
            onClick={(event) => event.stopPropagation()}
            onCheckedChange={(checked) => toggle(node.name, Boolean(checked))}
          />
        ),
        {
          size: 44,
          enableSorting: false,
          enableResizing: false,
          header: () => (
            <Checkbox
              checked={allVisibleChecked}
              aria-label="Count every node shown"
              onCheckedChange={(checked) =>
                setPicked(checked ? new Set(visible.map((node) => node.name)) : new Set())
              }
            />
          ),
        },
      ),
      indexColumn<Node>(
        "name",
        "Node",
        (node) => <span className="font-mono text-xs">{node.name}</span>,
        { size: 160, value: (node) => node.name },
      ),
      indexColumn<Node>(
        "ready",
        "Status",
        (node) => (
          <Badge variant={node.ready ? "secondary" : "destructive"}>
            {node.ready ? "Ready" : "Not ready"}
          </Badge>
        ),
        { size: 110, value: (node) => node.ready },
      ),
      indexColumn<Node>(
        "started",
        "Up",
        (node) => <span className="text-muted-foreground text-xs">{uptime(node.started)}</span>,
        { size: 90, value: (node) => node.started },
      ),
      indexColumn<Node>(
        "cpu",
        "CPU",
        (node) => (
          <Meter
            usage={node.cpu}
            detail={`${node.cpu.used.toFixed(2)} of ${node.cpu.total} cores`}
          />
        ),
        { size: 120, value: (node) => percent(node.cpu) },
      ),
      indexColumn<Node>(
        "memory",
        "Memory",
        (node) => (
          <Meter
            usage={node.memory}
            detail={`${bytes(node.memory.used)} of ${bytes(node.memory.total)}`}
          />
        ),
        { size: 120, value: (node) => percent(node.memory) },
      ),
      indexColumn<Node>(
        "disk",
        "Disk",
        (node) => (
          <Meter
            usage={node.disk}
            detail={`${bytes(node.disk.used)} of ${bytes(node.disk.total)}`}
          />
        ),
        { size: 120, value: (node) => percent(node.disk) },
      ),
      indexColumn<Node>(
        "pods",
        "Pods",
        (node) => <Meter usage={node.pods} detail={`${node.pods.used} of ${node.pods.total}`} />,
        { size: 120, value: (node) => percent(node.pods) },
      ),
      indexColumn<Node>(
        "cost",
        "$/day",
        (node) => (
          <span className="text-xs tabular-nums">{money(node.cost?.cost)}</span>
        ),
        { size: 90, value: (node) => node.cost?.cost ?? -1 },
      ),
      indexColumn<Node>(
        "idle",
        "Idle/day",
        (node) => (
          <span
            className="text-xs tabular-nums"
            title={
              node.cost?.idle != null && node.cost.cost > 0
                ? `${ratio(node.cost.idle / node.cost.cost)} of this node is unclaimed`
                : undefined
            }
          >
            {money(node.cost?.idle)}
          </span>
        ),
        { size: 90, value: (node) => node.cost?.idle ?? -1 },
      ),
      indexColumn<Node>(
        "efficiency",
        "Eff",
        (node) => (
          <span className="text-xs tabular-nums">{ratio(node.cost?.efficiency)}</span>
        ),
        { size: 70, value: (node) => node.cost?.efficiency ?? -1 },
      ),
      indexColumn<Node>(
        "os",
        "OS",
        (node) => (
          <span className="text-muted-foreground text-xs">
            {node.os} · {node.kernel} · {node.kubelet}
          </span>
        ),
        { size: 320, value: (node) => node.os },
      ),
    ],
    [picked, visible, allVisibleChecked],
  )

  return (
    <section className="flex flex-col gap-4">
      <div className="border-b">
        <IndexTable<Node>
          flush
          maxHeight="22rem"
          columns={columns}
          data={nodes}
          getRowId={(node) => node.name}
          search={fields}
          query={query}
          onQueryChange={setQuery}
          placeholder="Filter nodes"
          empty={
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No nodes</EmptyTitle>
                <EmptyDescription>The cluster reports no nodes.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          }
        />
      </div>

      <div className="px-4">
        <div className="mb-3 flex items-baseline gap-2">
          <h2 className="text-sm font-medium">
            {picked.size === 0 ? "All nodes" : `${counted.length} selected`}
          </h2>
          <span className="text-muted-foreground text-xs tabular-nums">
            {counted.length} of {nodes.length} nodes counted
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Total
            label="CPU"
            usage={totals.cpu}
            detail={`${totals.cpu.used.toFixed(2)} of ${totals.cpu.total} cores`}
          />
          <Total
            label="Memory"
            usage={totals.memory}
            detail={`${bytes(totals.memory.used)} of ${bytes(totals.memory.total)}`}
          />
          <Total
            label="Disk"
            usage={totals.disk}
            detail={`${bytes(totals.disk.used)} of ${bytes(totals.disk.total)}`}
          />
          <Total
            label="Pods"
            usage={totals.pods}
            detail={`${totals.pods.used} of ${totals.pods.total}`}
          />
        </div>
      </div>

      <div className="mx-4 mb-4 rounded-lg border p-4">
        <div className="mb-3 flex items-baseline gap-2">
          <h2 className="text-sm font-medium">Workloads</h2>
          <span className="text-muted-foreground text-xs tabular-nums">
            {running.length} pods on{" "}
            {picked.size === 0 ? "every node shown" : `${counted.length} selected`}
          </span>
        </div>

        <IndexTable<Pod>
          maxHeight="28rem"
          columns={podColumns}
          data={running}
          getRowId={(pod) => `${pod.namespace}/${pod.name}`}
          search={(pod) => [pod.namespace, pod.name, pod.status, pod.node]}
          placeholder="Filter pods"
          empty={
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Nothing running</EmptyTitle>
                <EmptyDescription>No pod is scheduled on these nodes.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          }
        />
      </div>
    </section>
  )
}
