[plaat-fm](../../../../README.md) / [packages/extension-system/extension-points](../README.md) / useExtensionPoint

# Function: useExtensionPoint()

```ts
function useExtensionPoint<I>(id): { [K in "appMenuItem" | "search" | "vault" | "menuItem" | "customComponent" | "sidebarNav" | "folderView" | "sidebarPanel" | "accountExtension" | "resourceIndicator" | "copilotTool"]: Payloads[K][] };
```

Defined in: [packages/extension-system/extension-points.ts:250](https://github.com/fork-handel/go-mruby-pure/blob/main/packages/extension-system/extension-points.ts#L250)

What is registered at a point, keyed by the point's own extension type:
`const { action } = useExtensionPoint(GLOBAL_FILES_CONTEXT_ACTIONS)`.

## Type Parameters

### I

`I` *extends* 
  \| `"app.runtime.header.app-menu"`
  \| `"app.runtime.preferences.panels"`
  \| `"app.runtime.global-progress-bar"`
  \| `"app.runtime.snackbars"`
  \| `"app.runtime.primary-action"`
  \| `"app.runtime.floating-action"`
  \| `"app.runtime.sidebar"`
  \| `"app.runtime.details"`
  \| `"app.runtime.header.left"`
  \| `"app.runtime.header.center"`
  \| `"app.runtime.header.right"`
  \| `"app.navItems"`
  \| `"app.header.sidebar.start"`
  \| `"app.header.sidebar.end"`
  \| `"app.header.start"`
  \| `"app.header.location"`
  \| `"app.header.end"`
  \| `"app.sidebar-nav.main"`
  \| `"app.sidebar-nav.bottom"`
  \| `"app.files.upload-menu"`
  \| `"app.files.quick-actions"`
  \| `"app.files.trash-quick-actions"`
  \| `"global.files.batch-actions"`
  \| `"global.spaces.batch-actions"`
  \| `"global.spaces.sidebar-actions"`
  \| `"global.spaces.create-actions"`
  \| `"app.files.shared-with-me.batch-actions"`
  \| `"app.files.trash-batch-actions"`
  \| `"app.files.trash-toolbar-actions"`
  \| `"global.files.context-actions"`
  \| `"global.files.default-action-fallback"`
  \| `"global.files.resource-table-actions"`
  \| `"global.files.sidebar"`
  \| `"app.files.sidebar.actions"`
  \| `"app.files.folder-views.folder"`
  \| `"app.files.folder-views.favorites"`
  \| `"app.files.folder-views.project-spaces"`
  \| `"app.files.folder-views.trash"`
  \| `"app.files.folder-views.trash-overview"`
  \| `"app.files.folder-views.shared-via-link"`
  \| `"app.files.folder-views.shared-with-others"`
  \| `"app.files.folder-views.shared-with-me"`
  \| `"app.files.folder-views.search"`
  \| `"app.files.sidebar.file-details.table"`
  \| `"app.files.sidebar.shares-panel.shared-with.top"`
  \| `"app.files.sidebar.shares-panel.shared-with.bottom"`
  \| `"app.files.sidebar.space-details.table"`
  \| `"global.files.resource-indicator"`
  \| `"app.admin-settings.spaces.create"`
  \| `"app.admin-settings.spaces.context-actions"`
  \| `"app.admin-settings.spaces.sidebar-actions"`
  \| `"app.admin-settings.spaces.batch-actions"`
  \| `"app.preview.toolbar-actions"`
  \| `"app.search.provider"`
  \| `"app.rclone-crypt.vault"`
  \| `"app.copilot.tools"`

## Parameters

### id

`I`

## Returns

\{ \[K in "appMenuItem" \| "search" \| "vault" \| "menuItem" \| "customComponent" \| "sidebarNav" \| "folderView" \| "sidebarPanel" \| "accountExtension" \| "resourceIndicator" \| "copilotTool"\]: Payloads\[K\]\[\] \}
