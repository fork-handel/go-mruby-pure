declare module "virtual:pages" {
  type Page = React.ComponentType<any> & {
    layout?: (page: React.ReactNode) => React.ReactNode
  }
  const pages: Record<string, () => Promise<{ default: Page }>>
  export default pages
}

// The modeler bundles and the moddle descriptors vendored beside them ship no types; each is
// used through a structural type at its call site.
declare module "camunda-bpmn-js/lib/camunda-platform/Modeler" {
  const Modeler: new (options: Record<string, unknown>) => any
  export default Modeler
}

declare module "camunda-dmn-js" {
  export const CamundaPlatformModeler: new (options: Record<string, unknown>) => any
}

declare module "@bpmn-io/add-exporter" {
  const addExporterModule: unknown
  export default addExporterModule
}

declare module "@/moddle/operaton-bpmn-moddle" {
  const descriptor: Record<string, unknown>
  export default descriptor
}

declare module "@/moddle/operaton-dmn-moddle" {
  const descriptor: Record<string, unknown>
  export default descriptor
}

declare module "@bpmn-io/form-js-editor" {
  export const FormEditor: new (options: Record<string, unknown>) => any
}

/** vite.config.ts's `define`: the build that wrote a diagram, for its `exporter` attribute. */
declare const __MODELER_VERSION__: string
