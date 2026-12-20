/**
 * The Adwaita vocabulary, defined in one place.
 *
 * Every name here comes from libadwaita's own documentation:
 * - CSS variables: css-variables.html
 * - style classes: style-classes.html
 * - appearance modes and preferences: styles-and-appearance.html
 *
 * The `--` prefixed entries are CSS custom property names (Adwaita's own).
 * The style class entries are the names that go on a widget (`.flat` is
 * stored as `flat`). Components should never invent a name that isn't
 * listed here; add it here first.
 *
 * This module is intentionally values-free: it defines the surface, not the
 * styling. The `tv()` presets that consume it live next to the widgets.
 */

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/** Any documented CSS custom property, e.g. `--window-bg-color`. */
export type AdwVariable = (typeof ADW_VARIABLES)[keyof typeof ADW_VARIABLES][number];

/** The widget family a style class belongs to. */
export type AdwClassGroup = keyof typeof ADW_CLASSES;

/** Any documented style class, e.g. `flat` for `.flat`. */
export type AdwStyleClass = (typeof ADW_CLASSES)[AdwClassGroup][number];

/** Widget states, expressed as pseudo-classes in Adwaita. */
export type AdwState = (typeof ADW_STATES)[number];

/** Appearance modes (`prefers-color-scheme`). */
export type AdwAppearance = (typeof ADW_APPEARANCE)[number];

/** Contrast preference (`prefers-contrast`). */
export type AdwContrast = (typeof ADW_CONTRAST)[number];

/** Text direction (`:dir()`). */
export type AdwDirection = (typeof ADW_DIRECTION)[number];

/* -------------------------------------------------------------------------- */
/* CSS variables                                                              */
/* -------------------------------------------------------------------------- */

/** GNOME palette, exposed by the Adwaita stylesheet. */
export const ADW_PALETTE = [
    '--blue-1',
    '--blue-2',
    '--blue-3',
    '--blue-4',
    '--blue-5',
    '--green-1',
    '--green-2',
    '--green-3',
    '--green-4',
    '--green-5',
    '--yellow-1',
    '--yellow-2',
    '--yellow-3',
    '--yellow-4',
    '--yellow-5',
    '--orange-1',
    '--orange-2',
    '--orange-3',
    '--orange-4',
    '--orange-5',
    '--red-1',
    '--red-2',
    '--red-3',
    '--red-4',
    '--red-5',
    '--purple-1',
    '--purple-2',
    '--purple-3',
    '--purple-4',
    '--purple-5',
    '--brown-1',
    '--brown-2',
    '--brown-3',
    '--brown-4',
    '--brown-5',
    '--light-1',
    '--light-2',
    '--light-3',
    '--light-4',
    '--light-5',
    '--dark-1',
    '--dark-2',
    '--dark-3',
    '--dark-4',
    '--dark-5',
] as const;

/** Accent colors: the background/foreground pair, the standalone color, and
 * the per-accent background colors. */
export const ADW_ACCENT = [
    '--accent-bg-color',
    '--accent-fg-color',
    '--accent-color',
    '--accent-blue',
    '--accent-teal',
    '--accent-green',
    '--accent-yellow',
    '--accent-orange',
    '--accent-red',
    '--accent-pink',
    '--accent-purple',
    '--accent-slate',
] as const;

/** Semantic state colors. Each is a bg/fg pair plus a standalone color. */
export const ADW_SEMANTIC_COLORS = [
    '--destructive-bg-color',
    '--destructive-fg-color',
    '--destructive-color',
    '--success-bg-color',
    '--success-fg-color',
    '--success-color',
    '--warning-bg-color',
    '--warning-fg-color',
    '--warning-color',
    '--error-bg-color',
    '--error-fg-color',
    '--error-color',
] as const;

/** Window and view surfaces. */
export const ADW_WINDOW = ['--window-bg-color', '--window-fg-color', '--view-bg-color', '--view-fg-color'] as const;

/** Header bar surfaces. */
export const ADW_HEADERBAR = [
    '--headerbar-bg-color',
    '--headerbar-fg-color',
    '--headerbar-border-color',
    '--headerbar-backdrop-color',
    '--headerbar-shade-color',
    '--headerbar-darker-shade-color',
] as const;

/** Sidebar surfaces. */
export const ADW_SIDEBAR = [
    '--sidebar-bg-color',
    '--sidebar-fg-color',
    '--sidebar-backdrop-color',
    '--sidebar-border-color',
    '--sidebar-shade-color',
] as const;

/** Secondary (middle pane) sidebar surfaces. */
export const ADW_SECONDARY_SIDEBAR = [
    '--secondary-sidebar-bg-color',
    '--secondary-sidebar-fg-color',
    '--secondary-sidebar-backdrop-color',
    '--secondary-sidebar-border-color',
    '--secondary-sidebar-shade-color',
] as const;

/** Card and boxed-list surfaces. */
export const ADW_CARD = ['--card-bg-color', '--card-fg-color', '--card-shade-color'] as const;

/** Tab overview and thumbnail surfaces. */
export const ADW_OVERVIEW = [
    '--overview-bg-color',
    '--overview-fg-color',
    '--thumbnail-bg-color',
    '--thumbnail-fg-color',
] as const;

/** Active toggle in AdwToggleGroup. */
export const ADW_ACTIVE_TOGGLE = ['--active-toggle-bg-color', '--active-toggle-fg-color'] as const;

/** Dialog and popover surfaces. */
export const ADW_DIALOG = ['--dialog-bg-color', '--dialog-fg-color'] as const;
export const ADW_POPOVER = ['--popover-bg-color', '--popover-fg-color', '--popover-shade-color'] as const;

/** Miscellaneous surfaces. */
export const ADW_MISC_COLORS = ['--shade-color', '--scrollbar-outline-color'] as const;

/** Fonts. Each font is a family/size pair and should be used together. */
export const ADW_FONTS = [
    '--document-font-family',
    '--document-font-size',
    '--monospace-font-family',
    '--monospace-font-size',
] as const;

/** Helpers provided for convenience (and automatic high-contrast support). */
export const ADW_HELPERS = [
    '--border-opacity',
    '--dim-opacity',
    '--disabled-opacity',
    '--border-color',
    '--window-radius',
    '--standalone-color-oklab',
] as const;

/** Deprecated GTK3 compatibility colors. They do not react to overrides. */
export const ADW_COMPATIBILITY_COLORS = [
    '--theme-bg-color',
    '--theme-fg-color',
    '--theme-base-color',
    '--theme-text-color',
    '--theme-selected-bg-color',
    '--theme-selected-fg-color',
    '--insensitive-bg-color',
    '--insensitive-fg-color',
    '--insensitive-base-color',
    '--borders',
    '--theme-unfocused-bg-color',
    '--theme-unfocused-fg-color',
    '--theme-unfocused-base-color',
    '--theme-unfocused-text-color',
    '--theme-unfocused-selected-bg-color',
    '--theme-unfocused-selected-fg-color',
    '--unfocused-insensitive-color',
    '--unfocused-borders',
] as const;

/** Every documented variable, grouped by the section it comes from. */
export const ADW_VARIABLES = {
    palette: ADW_PALETTE,
    accent: ADW_ACCENT,
    semanticColors: ADW_SEMANTIC_COLORS,
    window: ADW_WINDOW,
    headerbar: ADW_HEADERBAR,
    sidebar: ADW_SIDEBAR,
    secondarySidebar: ADW_SECONDARY_SIDEBAR,
    card: ADW_CARD,
    overview: ADW_OVERVIEW,
    activeToggle: ADW_ACTIVE_TOGGLE,
    dialog: ADW_DIALOG,
    popover: ADW_POPOVER,
    miscColors: ADW_MISC_COLORS,
    fonts: ADW_FONTS,
    helpers: ADW_HELPERS,
    compatibility: ADW_COMPATIBILITY_COLORS,
} as const;

/* -------------------------------------------------------------------------- */
/* Style classes                                                              */
/* -------------------------------------------------------------------------- */

/**
 * The documented style classes, grouped by the widget (or widget family)
 * that owns them. A component may only accept classes listed for its group.
 */
export const ADW_CLASSES = {
    /** GtkButton, and the button-like widgets the docs name. */
    button: [
        'suggested-action',
        'destructive-action',
        'flat',
        'raised',
        'circular',
        'pill',
        'osd',
        'opaque', // deprecated
    ],
    /** AdwToggleGroup / AdwInlineViewSwitcher. */
    toggleGroup: ['flat', 'round'],
    /** GtkBox grouping controls into one visual unit. */
    linked: ['linked'],
    /** GtkBox / AdwHeaderBar / GtkHeaderBar / GtkActionBar / GtkSearchBar. */
    toolbar: ['toolbar'],
    /** GtkSeparator used as whitespace inside a toolbar. */
    spacer: ['spacer'],
    /** Any widget. */
    dimmed: ['dimmed', 'dim-label'], // dim-label is deprecated
    /** Text-bearing widgets, mostly GtkLabel. */
    typography: [
        'title-1',
        'title-2',
        'title-3',
        'title-4',
        'heading',
        'document',
        'body',
        'caption',
        'caption-heading',
        'monospace',
        'numeric',
    ],
    /** Any widget. These also change the widget's accent color. */
    colors: ['accent', 'success', 'warning', 'error'],
    /** GtkListBox / GtkListView / GtkFlowBox / GtkGridView. */
    list: ['boxed-list', 'boxed-list-separate', 'navigation-sidebar'],
    /** Any widget; `.activatable` adds row-like states to a `.card`. */
    card: ['card', 'activatable'],
    /** GtkCheckButton used to select items. */
    selection: ['selection-mode'],
    /** GtkImage (or a widget containing one). */
    icon: ['icon-dropshadow', 'lowres-icon'],
    /** Any widget. */
    background: ['background'],
    /** Any widget. */
    view: ['view'],
    /** Any widget. */
    frame: ['frame'],
    /** AdwStatusPage. */
    statusPage: ['compact'],
    /** GtkPopover containing a GtkListBox or GtkListView. */
    popover: ['menu'],
    /** GtkWindow. */
    window: ['devel'],
    /** GtkSearchBar / AdwTabBar / GtkTextView. */
    inline: ['inline'],
    /** GtkScrolledWindow. */
    scrolledWindow: ['undershoot-top', 'undershoot-bottom', 'undershoot-start', 'undershoot-end'],
    /** AdwActionRow / AdwExpanderRow. */
    propertyRow: ['property'],
    /** Deprecated classes kept for compatibility; they should not be used in
     * new code, but they are part of the documented surface. */
    deprecated: ['app-notification', 'content', 'large-title', 'sidebar'],
} as const;

/* -------------------------------------------------------------------------- */
/* Variants / states                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Widget states. Adwaita expresses these as CSS pseudo-classes; on React
 * Native they come from `Pressable` state or `data-*` props.
 */
export const ADW_STATES = [
    'hover',
    'active',
    'checked',
    'indeterminate',
    'selected',
    'focus',
    'focus-within',
    'focus-visible',
    'disabled',
    'backdrop',
    'visited',
    'open',
    'drop-active',
] as const;

/** Appearance modes (`prefers-color-scheme`). */
export const ADW_APPEARANCE = ['light', 'dark'] as const;

/** Contrast preference (`prefers-contrast`). */
export const ADW_CONTRAST = ['regular', 'more'] as const;

/** Text direction (`:dir()`). */
export const ADW_DIRECTION = ['ltr', 'rtl'] as const;
