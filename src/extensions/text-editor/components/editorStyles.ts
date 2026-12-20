// web-pkg/src/editor/styles, inlined: Metro has no `?raw` import, and a DOM
// component injects its own stylesheet anyway (the same shape as
// excalidrawStyles.ts). Note content.css is only `@import` lines -- the rules
// are in the three files it pulls in, which is what is inlined here.
//
// The chrome upstream gets from its design system (toolbar buttons, menus,
// bubble bars) has no counterpart here, so it is written out, against this
// app's own shadcn token names.
export const EDITOR_CSS = String.raw`
/* --- theme tokens, ours --- */
/* A DOM component is a separate document on native, so the app's :root
   variables are out of reach: the palette is restated here. The names are the
   app's own shadcn tokens, and \`data-theme\` on the root picks the set --
   upstream's stylesheets name \`--oc-role-*\`, which is aliased onto them
   below. */
.text-editor {
  --background: #ffffff;
  --foreground: #1e1e20;
  --muted: rgba(0,0,0,0.08);
  --muted-foreground: rgba(0,0,0,0.60);
  --accent: rgba(0,0,0,0.05);
  --popover: #ffffff;
  --popover-foreground: #1e1e20;
  --card: rgba(0,0,0,0.04);
  --secondary: rgba(0,0,0,0.07);
  --border: rgba(0,0,0,0.14);
  --ring: rgba(0,0,0,0.32);
  --primary: #c84117;
  --primary-foreground: #ffffff;
  --destructive: #e01b24;
}

.text-editor[data-theme="dark"] {
  --background: #1e1e20;
  --foreground: #ffffff;
  --muted: rgba(255,255,255,0.16);
  --muted-foreground: rgba(255,255,255,0.62);
  --accent: rgba(255,255,255,0.07);
  --popover: #383838;
  --popover-foreground: #ffffff;
  --card: rgba(255,255,255,0.06);
  --secondary: rgba(255,255,255,0.10);
  --border: rgba(255,255,255,0.12);
  --ring: rgba(255,255,255,0.32);
  --primary: #c84117;
  --primary-foreground: #ffffff;
  --destructive: #e01b24;
}

/* Upstream's stylesheets are written against the design system's role names. */
.text-editor {
  --oc-role-surface: var(--background);
  --oc-role-on-surface: var(--foreground);
  --oc-role-on-surface-variant: var(--muted-foreground);
  --oc-role-outline-variant: var(--border);
  --oc-role-outline: var(--border);
  --oc-role-primary: var(--primary);
  --oc-role-on-primary: var(--primary-foreground);
  --oc-role-secondary: var(--secondary);
  --oc-role-surface-container: var(--card);
  --oc-role-surface-container-high: var(--muted);
  --oc-role-surface-container-highest: var(--muted);
  --oc-role-error: var(--destructive);
  --text-editor-zoom-factor: 1;

  color: var(--foreground);
  background: var(--background);
  /* Expo's DOM component page sets no font, so without this the editor gets
     the engine's default -- which is serif. The app's own shell
     (public/index.html) names the same stack. */
  font-family: -webkit-system-font, system-ui, sans-serif;
}

/* --- layout, ours --- */
/* The editor fills its container and scrolls inside it. Without this the
   content div grows to the height of the whole document, which on web -- where
   a DOM component renders inline rather than in a webview -- pushes the app's
   own chrome off the top of the window. */
.text-editor {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
.text-editor-source {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
  padding: 1rem;
  background: transparent;
  color: inherit;
  border: 0;
  resize: none;
  font-family: var(--font-mono, ui-monospace, monospace);
}
.text-editor-source:focus { outline: none; }

/* The measure. Upstream gets 800px from \`.text-editor-provider\`, a wrapper
   this port does not have, so the same rule is applied where the content is. */
.text-editor-content .ProseMirror {
  max-width: 800px;
}

/* --- typography, ours --- */
/* Upstream sets no heading sizes: they come from the design system's base
   styles, which this port does not have. */
.text-editor-content .ProseMirror > * + * { margin-top: 0.75em; }
.text-editor-content .ProseMirror h1 { font-size: 1.9em; font-weight: 700; line-height: 1.2; margin-top: 1.2em; }
.text-editor-content .ProseMirror h2 { font-size: 1.5em; font-weight: 700; line-height: 1.25; margin-top: 1.1em; }
.text-editor-content .ProseMirror h3 { font-size: 1.25em; font-weight: 600; line-height: 1.3; margin-top: 1em; }
.text-editor-content .ProseMirror h4 { font-size: 1.1em; font-weight: 600; }
.text-editor-content .ProseMirror h5,
.text-editor-content .ProseMirror h6 { font-size: 1em; font-weight: 600; }
.text-editor-content .ProseMirror strong { font-weight: 700; }
.text-editor-content .ProseMirror a { color: var(--primary); text-decoration: underline; }

/* --- toolbar, ours --- */
/* Upstream draws this with the design system's button components; there is
   nothing to inherit here, so the whole bar is styled. */
.text-editor-toolbar {
  flex: 0 0 auto;
  background: var(--background);
  border-bottom: 1px solid var(--border);
  padding: 4px 6px;
}
.text-editor-toolbar-group { gap: 1px; }
.text-editor-toolbar-group + .text-editor-toolbar-group {
  margin-left: 6px;
  padding-left: 7px;
  border-left: 1px solid var(--border);
}
.text-editor-toolbar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1px;
  min-width: 0;
  height: 30px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--foreground);
  cursor: pointer;
}
.text-editor-toolbar-btn:hover:not(:disabled) { background: var(--accent); }
.text-editor-toolbar-btn:active:not(:disabled) { background: var(--muted); }
.text-editor-toolbar-btn:disabled { opacity: 0.4; cursor: default; }
.text-editor-toolbar-btn--active { background: var(--muted); color: var(--foreground); }
.text-editor-toolbar-btn:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }

.text-editor-toolbar-dropdown {
  background: var(--popover);
  color: var(--popover-foreground);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 4px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.35);
}
.text-editor-toolbar-dropdown ul { list-style: none; margin: 0; padding: 0; }
.text-editor-toolbar-dropdown button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.text-editor-toolbar-dropdown button:hover:not(:disabled) { background: var(--accent); }
.text-editor-toolbar-dropdown button:disabled { opacity: 0.4; cursor: default; }

/* --- menus and bubble bars, ours --- */
.text-editor-slash-menu,
.text-editor-mention-menu {
  max-height: 320px;
  overflow-y: auto;
  min-width: 260px;
  padding: 4px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--popover);
  color: var(--popover-foreground);
  box-shadow: 0 8px 24px rgba(0,0,0,0.35);
}
.text-editor-slash-menu__group-title {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted-foreground);
  padding: 6px 8px 2px;
}
.text-editor-slash-menu ul,
.text-editor-mention-menu ul { list-style: none; margin: 0; padding: 0; }
.text-editor-slash-menu__item,
.text-editor-mention-menu__item {
  display: flex;
  width: 100%;
  gap: 8px;
  align-items: center;
  padding: 6px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.text-editor-slash-menu__item--selected,
.text-editor-mention-menu__item--selected,
.text-editor-slash-menu__item:hover,
.text-editor-mention-menu__item:hover { background: var(--accent); }
.text-editor-slash-menu__item-text { display: flex; flex-direction: column; }
.text-editor-slash-menu__item-description,
.text-editor-slash-menu__empty,
.text-editor-mention-menu__status {
  font-size: 11px;
  color: var(--muted-foreground);
  padding: 6px 8px;
}

.text-editor-link-bubble,
.text-editor-table-bubble,
.text-editor-link-panel,
.text-editor-search-panel {
  background: var(--popover);
  color: var(--popover-foreground);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.35);
}
.text-editor-link-bubble button,
.text-editor-table-bubble button,
.text-editor-link-panel button,
.text-editor-search-panel button {
  border: 0;
  border-radius: 6px;
  padding: 4px 8px;
  background: var(--secondary);
  color: inherit;
  cursor: pointer;
}
.text-editor-link-bubble button:hover,
.text-editor-table-bubble button:hover,
.text-editor-link-panel button:hover,
.text-editor-search-panel button:hover { background: var(--accent); }
.text-editor-link-panel input,
.text-editor-search-panel input[type="text"],
.text-editor-search-panel input:not([type]) {
  background: var(--background);
  color: var(--foreground);
  border: 1px solid var(--border);
  border-radius: 6px;
}

/* --- node views, from the .vue components' <style scoped> blocks --- */
/* CodeBlockComponent.vue */
.text-editor-code-block-language {
  position: absolute;
  right: 12px;
  top: 4px;
  display: inline-flex;
  align-items: center;
  color: var(--muted-foreground);
}
.text-editor-code-block-select {
  text-align: right;
  text-align-last: right;
  field-sizing: content;
  width: auto;
  min-width: 0;
  font-size: 12px;
  font-family: inherit;
  border: 0;
  background: transparent;
  color: inherit;
}
.text-editor-code-block-select:focus { box-shadow: none; outline: none; }
.text-editor-code-block-select:disabled { color: var(--muted-foreground); opacity: 0.75; cursor: not-allowed; }

/* FrontmatterComponent.vue */
.text-editor-frontmatter-label {
  position: absolute;
  right: 8px;
  top: 4px;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 12px;
  color: var(--muted-foreground);
  user-select: none;
}
.text-editor-frontmatter-content { white-space: pre-wrap; word-break: break-word; }

/* --- text-editor.css, from web-pkg/src/editor/styles --- */
.text-editor-content {
  --text-editor-zoom-factor: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
  container-type: inline-size;
}

.text-editor-provider .text-editor-content .ProseMirror {
  max-width: 800px;
  padding: 1rem;
}

.text-editor-content .ProseMirror {
  flex: 1;
  min-height: 100%;
  height: 100%;
  width: 100%;
  box-sizing: border-box;
  outline: none;
  border: none;
  margin: 0 auto;
  padding: 0;
  font-size: 15px;
  line-height: 1.6;
  zoom: var(--text-editor-zoom-factor);
}

/* The rule above is upstream's and sets \`padding: 0\`; it has the same
   specificity as the measure block further up and comes later, so that is
   what the surface actually gets -- the first line sat flush against the
   toolbar. Spacing goes here, after it, for that reason. */
.text-editor-content .ProseMirror {
  padding: 2rem 1.5rem 4rem;
}

.text-editor-content .ProseMirror:focus,
.text-editor-content .ProseMirror:focus-visible {
  outline: none;
  box-shadow: none;
}

.text-editor-content .ProseMirror p.is-editor-empty:first-child::before {
  content: attr(data-placeholder);
  float: left;
  color: var(--oc-role-outline-variant, rgba(0, 0, 0, 0.4));
  pointer-events: none;
  user-select: none;
  height: 0;
}

.text-editor-content .ProseMirror .text-editor-slash-filter {
  display: inline-flex;
  align-items: center;
  gap: 0.125rem;
  background: var(--oc-role-surface-container);
  color: var(--oc-role-on-surface-variant);
  border-radius: 0.25rem;
  padding: 0.125rem 0.25rem;
}

.text-editor-content .ProseMirror .text-editor-slash-filter::first-letter {
  color: var(--oc-role-secondary);
}

.text-editor-content .ProseMirror .text-editor-slash-filter--empty::after {
  content: attr(data-decoration-content);
  color: var(--oc-role-on-surface-variant);
  opacity: 0.9;
}

.text-editor-content .ProseMirror p {
  margin: 0 0 8px;
}

.text-editor-content .ProseMirror a {
  color: var(--oc-role-primary);
  text-decoration: underline;
  cursor: pointer;
}

.text-editor-content .ProseMirror .text-editor-mention {
  color: var(--oc-role-primary);
  font-weight: 600;
}

.text-editor-content .ProseMirror ul:not(.vs__dropdown-menu) {
  list-style-type: disc;
  padding-left: 20px;
  margin: 4px 0 8px;
}

.text-editor-content .ProseMirror ol {
  list-style-type: decimal;
  padding-left: 20px;
  margin: 4px 0 8px;
}

.text-editor-content .ProseMirror li:not(.vs__dropdown-option):not(.vs__no-options) {
  margin: 2px 0;
}

.text-editor-content .ProseMirror strong {
  font-weight: 600;
}

.text-editor-content .ProseMirror em {
  font-style: italic;
}

.text-editor-content .ProseMirror u {
  text-decoration: underline;
}

.text-editor-content .ProseMirror blockquote {
  border-left: 2px solid var(--oc-role-outline-variant);
  padding-left: 12px;
  margin: 4px 0 8px;
  font-style: italic;
  opacity: 0.9;
}

.text-editor-content textarea {
  font-size: 15px;
  zoom: var(--text-editor-zoom-factor);
}

/* Codeblock styles */
.text-editor-content .ProseMirror pre {
  font-size: 14px;
  background: var(--oc-role-surface-container-high);
  padding: 8px 12px;
  border-radius: 6px;
  margin: 1.5rem 0;
  overflow-x: auto;
}

/* Inline code styles */
.text-editor-content .ProseMirror :not(pre) > code {
  font-size: 13px;
  padding: 2px 4px;
  border-radius: 6px;
  background: var(--oc-role-surface-container-high);
}

.text-editor-content .ProseMirror .code-block {
  position: relative;
}

/* Frontmatter styles */
.text-editor-content .ProseMirror .text-editor-frontmatter {
  position: relative;
  margin: 0 0 1.5rem;
  padding: 8px 12px;
  border: 1px dashed var(--oc-role-outline-variant);
  border-radius: 6px;
  background: var(--oc-role-surface-container-high);
  color: var(--oc-role-on-surface-variant);
  font-size: 13px;
}

.text-editor-content .ProseMirror .text-editor-frontmatter pre {
  background: none;
  border-radius: 0;
  padding: 0;
  margin: 0;
  font-size: inherit;
}

/* Table styles */
.text-editor-content .ProseMirror table {
  border-collapse: collapse;
  margin: 8px 0;
  width: 100%;
}

.text-editor-content .ProseMirror th,
.text-editor-content .ProseMirror td {
  border: 1px solid var(--oc-role-outline-variant);
  padding: 6px 10px;
  text-align: left;
}

.text-editor-content .ProseMirror th {
  font-weight: 600;
  background: rgba(148, 163, 184, 0.08);
}

/* Task list styles */
.text-editor-content .ProseMirror ul[data-type='taskList'] {
  list-style-type: none;
  padding-left: 4px;
}

.text-editor-content .ProseMirror ul[data-type='taskList'] li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.text-editor-content .ProseMirror ul[data-type='taskList'] li label {
  margin-top: 2px;
}

/* Horizontal rule */
.text-editor-content .ProseMirror hr {
  border: none;
  border-top: 1px solid var(--oc-role-outline-variant);
  margin: 12px 0;
}

/* Reduce max-width to make room for drag handle + plus button when container is narrow */
@container (max-width: 840px) {
  .text-editor-provider .text-editor-content .ProseMirror {
    max-width: calc(100% - 6rem);
  }
}

/* --- resize-handle.css, from web-pkg/src/editor/styles --- */
/* Resize handle styles */

/* Prevent images from stretching */
.text-editor-content .ProseMirror img {
  height: auto !important;
}

.text-editor-content .ProseMirror [data-resize-handle] {
  position: absolute;
  width: 10px;
  height: 10px;
  display: block;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: 2px;
  z-index: 10;
  pointer-events: none;
  touch-action: none;
  opacity: 0;
  transition: opacity 120ms ease;
}

.text-editor-content .ProseMirror [data-resize-handle]:hover {
  background: rgba(0, 0, 0, 0.8);
}

.text-editor-content .ProseMirror [data-resize-wrapper] {
  overflow: visible;
}

.text-editor-content
  .ProseMirror
  [data-resize-container].ProseMirror-selectednode
  [data-resize-handle],
.text-editor-content
  .ProseMirror
  [data-resize-container][data-resize-state='true']
  [data-resize-handle] {
  opacity: 1;
  pointer-events: auto;
}

.text-editor-content .ProseMirror [data-resize-handle='top'],
.text-editor-content .ProseMirror [data-resize-handle='bottom'],
.text-editor-content .ProseMirror [data-resize-handle='left'],
.text-editor-content .ProseMirror [data-resize-handle='right'] {
  left: auto;
  right: auto;
  top: auto;
  bottom: auto;
}

.text-editor-content .ProseMirror [data-resize-handle='top-left'] {
  top: 0;
  left: 0;
  cursor: nwse-resize !important;
}

.text-editor-content .ProseMirror [data-resize-handle='top-right'] {
  top: 0;
  right: 0;
  cursor: nesw-resize !important;
}

.text-editor-content .ProseMirror [data-resize-handle='bottom-left'] {
  bottom: 0;
  left: 0;
  cursor: nesw-resize !important;
}

.text-editor-content .ProseMirror [data-resize-handle='bottom-right'] {
  bottom: 0;
  right: 0;
  cursor: nwse-resize !important;
}

.text-editor-content .ProseMirror [data-resize-handle='top'] {
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  cursor: ns-resize !important;
}

.text-editor-content .ProseMirror [data-resize-handle='bottom'] {
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  cursor: ns-resize !important;
}

.text-editor-content .ProseMirror [data-resize-handle='left'] {
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  cursor: ew-resize !important;
}

.text-editor-content .ProseMirror [data-resize-handle='right'] {
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  cursor: ew-resize !important;
}

.text-editor-content .ProseMirror [data-resize-state='true'] [data-resize-wrapper] {
  outline: 1px solid rgba(0, 0, 0, 0.25);
  border-radius: 0.125rem;
}

/* --- yjs-cursor.css, from web-pkg/src/editor/styles --- */
/* Remote-peer cursor + name label rendered by yCursorPlugin from
 * @tiptap/y-tiptap, wired by \`useTextEditor\` when an Awareness is bound.
 *
 * Without these the default browser block layout makes the label a
 * full-width band across the line. Selectors are unscoped so the same
 * styles apply to any consumer of the composable. */

.text-editor-content .collaboration-cursor__caret {
  position: relative;
  margin-left: -1px;
  margin-right: -1px;
  border-left: 1px solid;
  border-right: 1px solid;
  word-break: normal;
  pointer-events: none;
}

.text-editor-content .collaboration-cursor__label {
  position: absolute;
  top: -1.4em;
  left: -1px;
  font-size: 12px;
  font-style: normal;
  font-weight: 600;
  line-height: normal;
  user-select: none;
  color: white;
  padding: 0.1rem 0.3rem;
  border-radius: 3px 3px 3px 0;
  white-space: nowrap;
}

`;
