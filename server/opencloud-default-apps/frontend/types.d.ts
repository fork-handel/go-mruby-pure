declare module "virtual:pages" {
  type Page = React.ComponentType<any> & {
    layout?: (page: React.ReactNode) => React.ReactNode
  }
  const pages: Record<string, () => Promise<{ default: Page }>>
  export default pages
}

// bpmn-js and dmn-js are loaded by dynamic import and are not dependencies
// yet, so their deep entry points have no types to resolve. The viewers they
// hand back are used through a structural type at the call site.
declare module "bpmn-js/lib/NavigatedViewer" {
  const Viewer: new (options: Record<string, unknown>) => { destroy: () => void }
  export default Viewer
}

declare module "bpmn-js/lib/features/outline" {
  const OutlineModule: unknown
  export default OutlineModule
}

declare module "dmn-js/lib/Viewer" {
  const Viewer: new (options: Record<string, unknown>) => { destroy: () => void }
  export default Viewer
}
