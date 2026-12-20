/**
 * Adwaita widget presets.
 *
 * Every class string for the Adwaita look lives here, keyed by the names in
 * `gtk-classes.ts`. Components import a preset and pass variants; they never
 * carry their own state or color classes.
 *
 * State variants follow Adwaita's pseudo-classes. React Native has no
 * `:checked`/`:selected`/`:backdrop`, so those are driven by `data-*` props
 * (`data-checked`, `data-selected`, `data-backdrop`, `data-open`,
 * `data-drop-active`); `hover`, `active`, `focus`, `focus-visible` and
 * `disabled` map to the real selector prefixes.
 */
import {tv} from 'tailwind-variants';

/* Shared, literal state fragments (Tailwind scans them here). */
const windowHover = 'hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)]';
const windowActive = 'active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]';
const windowChecked = 'data-[checked=true]:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]';
const windowSelected = 'data-[selected=true]:bg-[color-mix(in_srgb,var(--color-accent-bg-color)_25%,transparent)]';
const windowDisabled = 'disabled:opacity-[var(--disabled-opacity)]';
const windowBackdrop = 'data-[backdrop=true]:bg-window-bg-color';
const windowFocus =
    'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:color-mix(in_srgb,var(--color-accent-color)_50%,transparent)]';

/* Button geometry shared by every variant; variants only override what differs. */
const buttonGeometry =
    'min-h-[24px] min-w-[16px] gap-[6px] rounded-[9px] px-[10px] py-[5px] font-bold outline-0 outline-transparent outline-offset-4';

export const button = tv({
    base: 'flex-row items-center justify-center transition-[background-color,box-shadow,outline-color,outline-width,outline-offset] duration-200',
    variants: {
        variant: {
            default: `${buttonGeometry} bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_15%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_30%,transparent)] data-[checked=true]:bg-[color-mix(in_srgb,var(--color-window-fg-color)_30%,transparent)]`,
            flat: `${buttonGeometry} bg-transparent hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_7%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_16%,transparent)]`,
            plain: 'bg-transparent',
            raised: `${buttonGeometry} bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_15%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_30%,transparent)]`,
            'suggested-action': `${buttonGeometry} outline-offset-5 bg-accent-bg-color text-accent-fg-color hover:bg-[color-mix(in_srgb,var(--color-accent-fg-color)_10%,var(--color-accent-bg-color))] active:bg-[color-mix(in_srgb,rgb(0_0_6)_20%,var(--color-accent-bg-color))]`,
            'destructive-action': `${buttonGeometry} bg-[color-mix(in_srgb,var(--color-destructive-color)_15%,transparent)] text-destructive-color hover:bg-[color-mix(in_srgb,var(--color-destructive-color)_20%,transparent)] active:bg-[color-mix(in_srgb,var(--color-destructive-color)_35%,transparent)]`,
            osd: 'min-h-[32px] min-w-[32px] gap-[6px] rounded-[9px] px-[10px] py-[5px] font-bold outline-0 outline-transparent outline-offset-5 bg-[rgb(0_0_0/65%)] text-[rgb(255_255_255/90%)] hover:bg-[color-mix(in_srgb,#000000_55.25%,#ffffff_9.75%)] hover:text-[#ffffff] active:bg-[color-mix(in_srgb,#000000_48.75%,#ffffff_16.25%)] active:text-[#ffffff]',
            opaque: `${buttonGeometry} bg-window-bg-color text-window-fg-color hover:bg-window-bg-color/90 active:bg-window-bg-color/80`,
        },
        pill: {true: 'rounded-full px-[32px] py-[10px]'},
        circular: {true: 'size-[34px] rounded-full p-0'},
        state: {
            checked: 'data-[checked=true]:bg-[color-mix(in_srgb,var(--color-window-fg-color)_30%,transparent)]',
            selected: windowSelected,
            focus: windowFocus,
            'focus-visible': windowFocus,
            disabled: windowDisabled,
            backdrop: 'data-[backdrop=true]:opacity-[var(--dim-opacity)]',
            open: 'data-[open=true]:bg-[color-mix(in_srgb,var(--color-window-fg-color)_30%,transparent)]',
            'drop-active':
                'data-[drop-active=true]:outline data-[drop-active=true]:outline-2 data-[drop-active=true]:outline-accent-bg-color',
        },
    },
    defaultVariants: {variant: 'default'},
});

export const toggleGroup = tv({
    base: 'flex-row rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] p-[2px]',
    variants: {
        flat: {true: 'bg-transparent'},
        round: {true: 'rounded-full'},
        state: {
            hover: windowHover,
            active: windowActive,
            checked: 'data-[checked=true]:bg-active-toggle-bg-color data-[checked=true]:text-active-toggle-fg-color',
            selected: 'data-[selected=true]:bg-active-toggle-bg-color data-[selected=true]:text-active-toggle-fg-color',
            focus: windowFocus,
            'focus-visible': windowFocus,
            disabled: 'opacity-[var(--disabled-opacity)]',
        },
    },
});

export const linked = tv({
    base: 'flex-row gap-0 [&>*]:rounded-none [&>*:first-child]:rounded-l-[9px] [&>*:last-child]:rounded-r-[9px]',
    variants: {
        linked: {true: ''},
        orientation: {horizontal: 'flex-row', vertical: 'flex-col'},
    },
    defaultVariants: {linked: true, orientation: 'horizontal'},
});

export const toolbar = tv({
    base: 'flex-row items-center gap-[6px] p-[6px] bg-headerbar-bg-color text-headerbar-fg-color',
    variants: {
        toolbar: {true: ''},
        state: {
            backdrop: 'data-[backdrop=true]:bg-headerbar-backdrop-color',
        },
    },
    defaultVariants: {toolbar: true},
});

export const spacer = tv({
    base: '',
    variants: {
        spacer: {true: 'opacity-0'},
    },
});

export const dimmed = tv({
    base: 'opacity-[var(--dim-opacity)]',
    variants: {
        dimmed: {true: ''},
        'dim-label': {true: ''},
        state: {
            disabled: windowDisabled,
        },
    },
});

// Font sizes: GTK sizes text relative to its parent (percentages) and in points. React Native
// takes only numbers, and Uniwind hands `%`/`pt` through as strings, which crash Android
// ("Error while updating property 'fontSize'"), so native gets the same sizes in px off RN's 14px base.
export const label = tv({
    base: 'text-window-fg-color',
    variants: {
        variant: {
            'title-1': 'web:text-[181%] native:text-[25px] font-extrabold tracking-tight',
            'title-2': 'web:text-[136%] native:text-[19px] font-extrabold tracking-tight',
            'title-3': 'web:text-[136%] native:text-[19px] font-bold tracking-tight',
            'title-4': 'web:text-[118%] native:text-[17px] font-bold tracking-tight',
            heading: 'font-bold',
            document:
                'font-[family-name:var(--document-font-family)] web:text-[length:var(--document-font-size)] native:text-[16px] leading-[140%]',
            body: 'font-normal leading-[140%]',
            caption: 'web:text-[82%] native:text-[12px] font-normal leading-[140%]',
            'caption-heading': 'web:text-[82%] native:text-[12px] font-bold',
            monospace:
                'font-[family-name:var(--monospace-font-family)] web:text-[length:var(--monospace-font-size)] native:text-[15px]',
            'dim-label': 'web:text-[82%] native:text-[12px] opacity-[var(--dim-opacity)]',
        },
        color: {
            accent: 'text-accent-color',
            success: 'text-success-color',
            warning: 'text-warning-color',
            error: 'text-error-color',
        },
        numeric: {true: 'tabular-nums'},
        dimmed: {true: 'opacity-[var(--dim-opacity)]'},
        state: {
            disabled: windowDisabled,
        },
    },
});

/** The list surface (a boxed list, or a sidebar pane). */
export const listContainer = tv({
    base: 'overflow-hidden',
    variants: {
        'boxed-list': {true: 'rounded-[12px] bg-card-bg-color text-card-fg-color'},
        'boxed-list-separate': {true: 'gap-[6px] bg-transparent'},
        'navigation-sidebar': {true: 'bg-transparent text-inherit px-0 pt-[6px] pb-[4px]'},
    },
});

/** A row inside a list. */
export const listItem = tv({
    base: 'min-h-[40px] flex-row items-center gap-[6px] px-3 outline-0 outline-transparent outline-offset-4',
    variants: {
        activatable: {true: `${windowHover} ${windowActive}`},
        state: {
            hover: windowHover,
            active: windowActive,
            checked: windowChecked,
            selected: 'data-[selected=true]:bg-[color-mix(in_srgb,var(--color-accent-bg-color)_25%,transparent)]',
            focus: windowFocus,
            disabled: windowDisabled,
        },
    },
});

export const card = tv({
    base: 'rounded-[12px] bg-card-bg-color p-3 text-card-fg-color outline-0 outline-transparent outline-offset-5',
    variants: {
        card: {true: ''},
        activatable: {
            true: 'hover:bg-card-bg-color/80 active:bg-card-bg-color/60',
        },
        state: {
            checked: 'data-[checked=true]:bg-[color-mix(in_srgb,var(--color-accent-bg-color)_25%,transparent)]',
            selected: windowSelected,
            disabled: windowDisabled,
        },
    },
});

export const selection = tv({
    base: 'size-[24px] items-center justify-center rounded-full',
    variants: {
        'selection-mode': {true: 'size-[32px]'},
        state: {
            checked: 'data-[checked=true]:bg-accent-bg-color data-[checked=true]:text-accent-fg-color',
            selected: 'data-[selected=true]:bg-accent-bg-color data-[selected=true]:text-accent-fg-color',
            disabled: windowDisabled,
        },
    },
});

export const icon = tv({
    base: '',
    variants: {
        'icon-dropshadow': {true: 'shadow'},
        'lowres-icon': {true: 'shadow-sm'},
    },
});

export const background = tv({
    base: 'bg-window-bg-color text-window-fg-color',
    variants: {background: {true: ''}},
});

export const view = tv({
    base: 'bg-view-bg-color text-view-fg-color',
    variants: {view: {true: ''}},
});

export const frame = tv({
    base: 'border border-border-color',
    variants: {frame: {true: ''}},
});

export const popover = tv({
    base: 'rounded-[12px] bg-popover-bg-color p-[6px]',
    variants: {
        menu: {true: 'min-w-[244px]'},
        state: {
            hover: 'hover:bg-[color-mix(in_srgb,var(--color-popover-fg-color)_4%,transparent)]',
            active: 'active:bg-[color-mix(in_srgb,var(--color-popover-fg-color)_8%,transparent)]',
            focus: 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-bg-color',
            disabled: windowDisabled,
        },
    },
});

export const window = tv({
    base: 'bg-window-bg-color text-window-fg-color rounded-[var(--window-radius)]',
    variants: {
        devel: {true: ''},
        state: {backdrop: windowBackdrop},
    },
});

export const inline = tv({
    base: 'bg-window-bg-color',
    variants: {inline: {true: ''}},
});

export const scrolledWindow = tv({
    base: 'min-h-0',
    variants: {
        'undershoot-top': {true: 'shadow-[inset_0_1px_var(--color-shade-color)]'},
        'undershoot-bottom': {true: 'shadow-[inset_0_-1px_var(--color-shade-color)]'},
        'undershoot-start': {true: ''},
        'undershoot-end': {true: ''},
    },
});

export const propertyRow = tv({
    base: '',
    variants: {
        property: {
            true: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        },
    },
});

export const row = tv({
    base: 'min-h-[50px] flex-row items-center gap-[6px] rounded-[12px] px-3 outline-0 outline-transparent outline-offset-4',
    variants: {
        activatable: {true: `${windowHover} ${windowActive}`},
        state: {
            selected: windowSelected,
            focus: windowFocus,
            disabled: windowDisabled,
        },
    },
});

export const entry = tv({
    base: 'min-h-[34px] rounded-[9px] border-0 bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-window-fg-color gap-[6px] outline-0 outline-transparent outline-offset-4 [appearance:none]',
    variants: {
        state: {
            focus: 'focus:outline focus:outline-2 focus:-outline-offset-2 focus:outline-[color:color-mix(in_srgb,var(--color-accent-color)_50%,transparent)]',
            'focus-visible':
                'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:color-mix(in_srgb,var(--color-accent-color)_50%,transparent)]',
            disabled: windowDisabled,
            error: 'outline outline-2 -outline-offset-1 outline-error-color',
        },
    },
});

export const toggleSwitch = tv({
    base: 'h-[26px] w-[48px] rounded-[14px] p-[3px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_15%,transparent)] hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_20%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_25%,transparent)] outline-0 outline-transparent outline-offset-5',
    variants: {
        state: {
            checked:
                'data-[checked=true]:bg-accent-bg-color data-[checked=true]:text-accent-fg-color data-[checked=true]:hover:bg-accent-bg-color data-[checked=true]:active:bg-accent-bg-color',
            disabled: windowDisabled,
            focus: windowFocus,
        },
    },
});

export const dialog = tv({
    base: 'overflow-hidden rounded-[15px] bg-dialog-bg-color text-dialog-fg-color',
    variants: {
        presentation: {
            floating: 'w-full border border-border-color',
            'bottom-sheet': 'w-full rounded-b-none border-t border-border-color',
        },
        state: {
            backdrop: 'data-[backdrop=true]:bg-dialog-bg-color',
            focus: 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-bg-color',
        },
    },
    defaultVariants: {presentation: 'floating'},
});

export const headerbar = tv({
    base: 'min-h-[47px] flex-row items-center gap-2 bg-headerbar-bg-color px-2 text-headerbar-fg-color',
    variants: {
        state: {
            backdrop: 'data-[backdrop=true]:bg-headerbar-backdrop-color',
            hover: 'hover:bg-[color-mix(in_srgb,var(--color-headerbar-fg-color)_4%,transparent)]',
            active: 'active:bg-[color-mix(in_srgb,var(--color-headerbar-fg-color)_8%,transparent)]',
        },
    },
});

/** The sidebar pane. */
export const sidebarContainer = tv({
    base: 'bg-sidebar-bg-color text-sidebar-fg-color',
    variants: {
        state: {
            backdrop: 'data-[backdrop=true]:bg-sidebar-backdrop-color',
        },
    },
});

/** A row inside a sidebar. Selected rows are neutral, not accent. */
export const sidebarItem = tv({
    base: 'min-h-[36px] flex-row items-center gap-3 rounded-[9px] px-2 py-0',
    variants: {
        state: {
            hover: 'hover:bg-[color-mix(in_srgb,var(--color-sidebar-fg-color)_7%,transparent)]',
            active: 'active:bg-[color-mix(in_srgb,var(--color-sidebar-fg-color)_16%,transparent)]',
            selected: 'data-[selected=true]:bg-[color-mix(in_srgb,var(--color-sidebar-fg-color)_10%,transparent)]',
            focus: windowFocus,
            disabled: windowDisabled,
        },
    },
});

/** Deprecated documented classes, kept for compatibility. */
export const deprecated = tv({
    variants: {
        'app-notification': {true: 'rounded-b-[12px]'},
        content: {true: ''},
        'large-title': {true: 'text-[30px] font-light'},
    },
});

/** The documented popover helper boxes, used by menu popovers. */
export const popoverBox = tv({
    variants: {
        kind: {
            'circular-buttons': 'flex-row justify-center gap-[6px]',
            'inline-buttons': 'flex-row gap-[6px]',
        },
    },
});

/* -------------------------------------------------------------------------- */
/* Component presets (single source of truth)                                 */
/* -------------------------------------------------------------------------- */

export const separator = tv({
    base: 'min-h-px min-w-px bg-[color-mix(in_srgb,currentColor_var(--border-opacity),transparent)]',
    variants: {
        orientation: {horizontal: 'h-px w-full', vertical: 'w-px self-stretch'},
        spacer: {true: 'bg-transparent'},
    },
    defaultVariants: {orientation: 'horizontal'},
});

export const checkButton = tv({
    slots: {
        root: '-m-3 p-3 disabled:opacity-[var(--disabled-opacity)]',
        box: 'h-[20px] w-[20px] items-center justify-center rounded-[6px] border-2 border-border-color bg-transparent text-accent-fg-color data-[checked=true]:border-accent-bg-color data-[checked=true]:bg-accent-bg-color',
        mark: 'h-0.5 w-2.5 rounded-full bg-accent-fg-color',
        icon: 'text-accent-fg-color',
    },
});

export const radio = tv({
    slots: {
        root: 'size-[14px] items-center justify-center rounded-full border border-[color-mix(in_srgb,currentColor_25%,transparent)] bg-transparent p-[2px]',
        dot: 'size-[6px] rounded-full bg-window-fg-color',
    },
});

export const radioButton = tv({
    slots: {
        root: '-m-3 p-3 disabled:opacity-[var(--disabled-opacity)]',
        box: 'size-[20px] items-center justify-center rounded-full border-2 border-border-color bg-transparent data-[checked=true]:border-accent-bg-color data-[checked=true]:bg-accent-bg-color',
        dot: 'size-[8px] rounded-full bg-accent-fg-color',
    },
});

export const toggleButton = tv({
    slots: {
        root: 'h-[34px] w-[34px] items-center justify-center rounded-lg hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)] data-[checked=true]:bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)]',
        icon: 'text-window-fg-color opacity-[var(--dim-opacity)]',
    },
    variants: {
        linked: {true: {root: 'rounded-none'}, false: {root: 'rounded-lg'}},
        checked: {true: {icon: 'text-window-fg-color opacity-100'}},
    },
    defaultVariants: {linked: false},
});

export const modelButton = tv({
    slots: {
        root: 'min-h-[32px] min-w-[40px] flex-row items-center gap-2.5 rounded-[9px] bg-transparent px-3 py-0 hover:bg-[color-mix(in_srgb,var(--color-popover-fg-color)_10%,transparent)] active:bg-[color-mix(in_srgb,var(--color-popover-fg-color)_19%,transparent)] disabled:opacity-[var(--disabled-opacity)]',
        icon: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        label: 'min-w-0 flex-1 text-[13.5px] text-popover-fg-color',
        check: 'w-4 items-center justify-center text-window-fg-color',
        radioDot: 'size-2 rounded-full bg-current',
        submenu: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        badge: 'h-[19px] min-w-[19px] items-center justify-center rounded-full bg-accent-bg-color px-1.5',
        badgeLabel: 'text-[11px] font-bold text-accent-fg-color',
    },
    variants: {
        destructive: {
            true: {icon: 'text-destructive-color', label: 'min-w-0 flex-1 text-[13.5px] text-destructive-color'},
        },
    },
});

export const menuButton = tv({
    slots: {
        root: 'h-[34px] flex-row items-center gap-1 rounded-lg hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)] data-[open=true]:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
        icon: 'text-window-fg-color',
        label: 'text-[13.5px] font-semibold text-window-fg-color',
        chevron: 'text-window-fg-color',
    },
    variants: {hasLabel: {true: {root: 'px-2'}, false: {root: 'w-[34px] justify-center px-0'}}},
});

export const popoverMenu = tv({
    slots: {
        panel: 'min-w-[244px] rounded-[15px] bg-popover-bg-color p-2 text-popover-fg-color',
        separator: 'mx-2 my-[5px] h-px bg-border-color',
        section: '',
        sectionLabel: 'px-3 pb-1 pt-2 text-[12px] font-bold text-window-fg-color opacity-[var(--dim-opacity)]',
    },
});

export const popoverPanel = tv({
    slots: {
        root: 'overflow-hidden rounded-[12px] bg-popover-bg-color p-2 text-popover-fg-color shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_5px_1px_rgba(0,0,0,0.09),0_2px_14px_3px_rgba(0,0,0,0.05)]',
    },
});

export const comboRow = tv({
    slots: {
        toggle: 'shrink-0 flex-row items-center gap-[6px]',
        value: 'max-w-[150px] text-[15px] text-window-fg-color',
        chevron: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        list: 'min-w-[180px] rounded-[12px] bg-popover-bg-color p-1',
        option: 'data-[selected=true]:bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)]',
    },
});

// AdwAlertDialog / AdwMessageDialog (stylesheet/widgets/_message-dialog.scss).
// Message area: padding 32 24 9, spacing 24; .has-heading.has-body spacing 10, child +8.
// Short: padding 24 18 9, spacing 18; .has-heading.has-body spacing 6.
// Response area: padding 12 24 24, spacing 12. Short: padding 9 18 18.
// Response buttons: min-height 24, min-width 60, padding 10 20, radius 12. Short: min-width 0, padding 8 16.
// Layout is horizontal (equal widths) and switches to vertical "compact" when buttons don't fit.
export const alertDialog = tv({
    slots: {
        sheet: 'rounded-[18px]',
        messageArea: 'w-full self-stretch pb-[9px]',
        heading: 'text-center text-[17px] font-bold text-dialog-fg-color',
        body: 'text-center text-[13.5px] leading-[1.4] text-dialog-fg-color',
        child: 'w-full self-stretch',
        entry: 'min-h-[34px] w-full self-stretch rounded-[9px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-[9px] text-[13.5px] text-dialog-fg-color',
        form: 'w-full gap-3 self-stretch',
        field: 'w-full gap-1.5 self-stretch',
        fieldLabel: 'text-[13.5px] text-dialog-fg-color opacity-[var(--dim-opacity)]',
        fieldError: 'text-[12.5px] text-destructive-color',
        responseArea: 'w-full self-stretch',
        // Layout/metrics only; visual appearance comes from GtkButton variant (default/suggested-action/destructive-action).
        response: 'min-h-[24px] min-w-[60px] rounded-[12px] px-5 py-[10px]',
        responseLabel: 'text-center font-bold',
    },
    variants: {
        appearance: {
            default: {responseLabel: 'text-dialog-fg-color'},
            suggested: {responseLabel: 'text-accent-fg-color'},
            destructive: {responseLabel: 'text-destructive-color'},
        },
        disabled: {true: {response: 'opacity-[var(--disabled-opacity)]'}},
        short: {
            true: {
                messageArea: 'gap-[18px] px-[18px] pt-6',
                responseArea: 'gap-3 px-[18px] pb-[18px] pt-[9px]',
                response: 'min-w-0 px-4 py-2',
            },
            false: {messageArea: 'gap-6 px-6 pt-8', responseArea: 'gap-3 px-6 pb-6 pt-3'},
        },
        tight: {true: {messageArea: 'gap-[10px]', child: 'mt-2'}},
        compact: {
            true: {responseArea: 'flex-col', response: 'w-full self-stretch'},
            false: {responseArea: 'flex-row', response: 'flex-1'},
        },
    },
    defaultVariants: {short: false},
});

export const dialogSurface = tv({
    slots: {
        dimming: 'flex-1 flex-col bg-shade-color',
        sheet: 'flex-col items-stretch justify-start overflow-hidden rounded-[15px] bg-dialog-bg-color text-dialog-fg-color shadow-[0_0_14px_2px_rgba(0,0,6,0.03),0_0_5px_2px_rgba(0,0,6,0.10),0_0_0_1px_rgba(0,0,0,0.05)]',
        header: 'h-[47px] w-full flex-row items-center gap-2 px-2',
        title: 'flex-1 text-center text-[15px] font-bold text-dialog-fg-color',
        close: 'size-8 items-center justify-center rounded-full',
        closeIcon: 'text-dialog-fg-color',
        content: 'min-h-0 w-full',
    },
    variants: {
        presentation: {
            floating: {dimming: 'items-center justify-center p-6', sheet: 'w-full rounded-[15px]'},
            'bottom-sheet': {dimming: 'justify-end', sheet: 'w-full rounded-t-[15px]'},
        },
    },
    defaultVariants: {presentation: 'floating'},
});

export const actionRow = tv({
    slots: {
        root: 'min-h-[54px] flex-row items-center gap-[6px] px-3 transition-colors duration-200',
        prefix: 'shrink-0 flex-row items-center',
        body: 'min-w-0 flex-1 flex-col justify-center gap-[3px] py-[9px]',
        icon: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        title: 'text-[15px] font-normal text-window-fg-color',
        subtitle: 'text-[12px] text-window-fg-color opacity-[var(--dim-opacity)]',
        suffix: 'shrink-0 flex-row items-center gap-[6px]',
        split: 'min-h-[54px] flex-row items-center',
        splitMain:
            'min-h-[54px] flex-1 flex-row items-center gap-[6px] self-stretch pl-3 transition-colors duration-200',
        trailingAction: 'shrink-0 flex-row items-center pr-3',
    },
    variants: {
        activatable: {
            true: {
                root: 'hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
                splitMain:
                    'hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
            },
        },
        destructive: {true: {title: 'text-destructive-color'}},
        hasTrailingAction: {true: {splitMain: 'pr-2'}, false: {splitMain: 'pr-3'}},
        disabled: {true: {root: 'opacity-[var(--disabled-opacity)]', splitMain: 'opacity-[var(--disabled-opacity)]'}},
    },
});

export const entryRow = tv({
    slots: {
        root: 'min-h-[54px] flex-row items-center px-[6px] outline-0 outline-transparent outline-offset-5',
        prefixes: 'shrink-0 flex-row items-center gap-[6px] pl-[6px]',
        suffixes: 'shrink-0 flex-row items-center gap-[6px] pr-[6px]',
        editable: 'h-[50px] flex-1 justify-center px-[6px]',
        title: 'absolute left-[6px] right-[6px] text-[12px] text-window-fg-color opacity-[var(--dim-opacity)] transition-all duration-150',
        input: 'w-full min-w-0 border-0 bg-transparent p-0 pt-[18px] text-[15px] text-window-fg-color outline-none',
        error: 'px-3 pb-2 pt-1 text-[12px] text-destructive-color',
        applyButton: 'size-[24px] shrink-0 items-center justify-center rounded-full p-[5px]',
        applyIcon: 'text-accent-color',
    },
    variants: {
        focused: {
            true: {
                root: 'bg-transparent outline outline-2 -outline-offset-2 outline-accent-bg-color',
                title: 'text-accent-color',
            },
        },
        hasError: {true: {title: 'text-destructive-color'}},
        disabled: {true: {root: 'opacity-[var(--disabled-opacity)]', input: 'opacity-[var(--disabled-opacity)]'}},
    },
});

export const passwordEntryRow = tv({
    slots: {
        root: 'min-h-[54px] flex-row items-center px-[6px]',
        editable: 'h-[54px] flex-1 justify-center px-[6px]',
        title: 'absolute left-[6px] right-[6px] text-[12px] text-window-fg-color opacity-[var(--dim-opacity)] transition-all duration-150',
        input: 'w-full min-w-0 border-0 bg-transparent p-0 pt-[18px] text-[15px] text-window-fg-color outline-none',
        toggle: 'size-8 shrink-0 items-center justify-center rounded-full p-0 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
        toggleIcon: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        error: 'px-3 pb-2 pt-1 text-[12px] text-destructive-color',
    },
    variants: {
        focused: {
            true: {
                root: 'bg-transparent outline outline-2 -outline-offset-2 outline-accent-bg-color',
                title: 'text-accent-color',
            },
        },
        hasError: {true: {title: 'text-destructive-color'}},
        disabled: {true: {root: 'opacity-[var(--disabled-opacity)]'}},
    },
});

export const expanderRow = tv({
    slots: {
        root: 'overflow-hidden',
        header: 'min-h-[50px] flex-row items-center gap-[6px] px-3 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
        prefix: 'shrink-0 flex-row items-center',
        body: 'min-w-0 flex-1 flex-col justify-center gap-[3px] py-[9px]',
        title: 'text-[15px] font-normal text-window-fg-color',
        subtitle: 'text-[12px] text-window-fg-color opacity-[var(--dim-opacity)]',
        suffix: 'shrink-0 flex-row items-center gap-[6px]',
        arrow: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        nested: 'bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)]',
    },
    variants: {
        disabled: {true: {header: 'opacity-[var(--disabled-opacity)] hover:bg-transparent active:bg-transparent'}},
    },
});

export const switchRow = tv({
    slots: {
        root: 'min-h-[54px] flex-row items-center gap-[6px] px-3',
        prefix: 'shrink-0 flex-row items-center',
        body: 'min-w-0 flex-1 flex-col justify-center gap-[3px] py-[8px]',
        title: 'text-[15px] font-normal text-window-fg-color',
        subtitle: 'text-[12px] text-window-fg-color opacity-[var(--dim-opacity)]',
        suffix: 'shrink-0 flex-row items-center gap-[6px]',
    },
    variants: {
        activatable: {
            true: {
                root: 'hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
            },
        },
        disabled: {true: {root: 'opacity-[var(--disabled-opacity)]'}},
    },
});

export const spinRow = tv({
    slots: {
        root: 'min-h-[50px] flex-row items-center gap-[6px] px-3',
        prefix: 'shrink-0 flex-row items-center',
        body: 'min-w-0 flex-1 flex-col justify-center gap-[3px] py-[9px]',
        title: 'text-[15px] font-normal text-window-fg-color',
        subtitle: 'text-[12px] text-window-fg-color opacity-[var(--dim-opacity)]',
        controls: 'shrink-0 flex-row items-center gap-[6px]',
        btn: 'size-[30px] items-center justify-center rounded-full p-0 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
        value: 'min-w-[40px] text-center text-[15px] text-window-fg-color',
        icon: 'text-window-fg-color',
    },
    variants: {disabled: {true: {root: 'opacity-[var(--disabled-opacity)]'}}},
});

export const sidebar = tv({
    slots: {
        root: 'min-h-0 flex-1 flex-col bg-sidebar-bg-color text-sidebar-fg-color',
        scroller: 'min-h-0 flex-1',
        content: 'min-h-0 flex-1 px-1.5',
        footer: 'shrink-0 gap-1.5 border-t border-border-color p-1.5',
    },
});

export const sidebarItemDef = tv({
    slots: {
        root: 'min-h-[36px] flex-row items-center gap-3 rounded-[9px] px-2 py-0 hover:bg-[color-mix(in_srgb,var(--color-sidebar-fg-color)_7%,transparent)] active:bg-[color-mix(in_srgb,var(--color-sidebar-fg-color)_16%,transparent)] data-[selected=true]:bg-[color-mix(in_srgb,var(--color-sidebar-fg-color)_10%,transparent)]',
        icon: 'text-sidebar-fg-color opacity-[var(--dim-opacity)]',
        label: 'min-w-0 flex-1 text-[14px] font-medium text-sidebar-fg-color data-[selected=true]:font-semibold',
        count: 'text-[12px] font-semibold text-sidebar-fg-color opacity-[var(--dim-opacity)]',
    },
    variants: {
        selected: {
            true: {root: 'data-[selected=true]:bg-[color-mix(in_srgb,var(--color-sidebar-fg-color)_10%,transparent)]'},
        },
    },
});

export const headerBar = tv({
    slots: {
        root: 'min-h-[54px] shrink-0 flex-row items-stretch bg-headerbar-bg-color text-headerbar-fg-color md:min-h-[47px]',
        row: 'min-w-0 flex-1 flex-row items-center gap-2',
        start: 'shrink-0 flex-row items-center gap-2',
        title: 'min-w-0 flex-1 flex-row justify-center',
        titleLabel: 'text-[15px] font-bold leading-tight text-headerbar-fg-color',
        end: 'shrink-0 flex-row items-center gap-1',
        backButton:
            'size-[34px] shrink-0 items-center justify-center rounded-lg hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
        backIcon: 'text-headerbar-fg-color',
    },
    variants: {selectionMode: {true: {row: 'px-2.5'}, false: {row: 'px-1.5 md:px-[7px]'}}},
    defaultVariants: {selectionMode: false},
});

export const navigationView = tv({
    slots: {
        root: 'min-h-0 flex-1',
        header: 'bg-sidebar-bg-color',
        back: 'h-[34px] w-[34px] items-center justify-center rounded-lg hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
        backIcon: 'text-window-fg-color',
        body: 'px-2 pb-2',
    },
});

export const viewSwitcherBar = tv({
    slots: {
        root: 'h-[72px] shrink-0 flex-row bg-headerbar-bg-color px-1 pb-2.5 pt-1.5 md:hidden',
        item: 'flex-1 items-center justify-center gap-1 rounded-lg hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)] data-[selected=true]:bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)]',
        icon: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        badge: 'absolute -right-1.5 -top-1 h-4 min-w-4 items-center justify-center rounded-full bg-accent-bg-color px-1',
        badgeLabel: 'text-[10px] font-bold text-accent-fg-color',
        label: 'text-[11.5px] font-semibold text-window-fg-color opacity-[var(--dim-opacity)] data-[selected=true]:text-accent-color data-[selected=true]:opacity-100',
    },
    variants: {active: {true: {icon: 'text-accent-color opacity-100'}}},
});

export const splitButton = tv({
    slots: {
        root: 'h-8 flex-row items-center overflow-hidden rounded-[9px]',
        action: 'h-8 flex-row items-center gap-[7px] pl-2.5 pr-3 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_20%,transparent)]',
        label: 'text-[13.5px] font-semibold',
        divider: 'h-8 w-px bg-[color-mix(in_srgb,var(--color-window-fg-color)_20%,transparent)]',
        arrow: 'h-8 w-7 items-center justify-center hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_20%,transparent)]',
        tint: 'text-window-fg-color',
    },
    variants: {
        variant: {
            suggested: {
                root: 'bg-accent-bg-color',
                tint: 'text-accent-fg-color',
                label: 'text-[13.5px] font-semibold text-accent-fg-color',
            },
            destructive: {
                root: 'bg-destructive-bg-color',
                tint: 'text-destructive-fg-color',
                label: 'text-[13.5px] font-semibold text-destructive-fg-color',
            },
            flat: {
                root: 'bg-transparent',
                action: 'h-[34px] px-2 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_7%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_16%,transparent)]',
                divider: 'h-[24px] w-px bg-[color-mix(in_srgb,var(--color-window-fg-color)_15%,transparent)]',
                arrow: 'h-[34px] w-[24px] hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_7%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_16%,transparent)]',
                tint: 'text-window-fg-color',
            },
        },
    },
    defaultVariants: {variant: 'suggested'},
});

export const buttonRow = tv({
    slots: {
        root: 'min-h-[40px] flex-row items-center justify-center gap-[6px] rounded-[12px] px-3 transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
        icon: 'shrink-0 text-window-fg-color opacity-80',
        title: 'text-center text-[15px] font-bold text-window-fg-color',
    },
    variants: {
        suggested: {
            true: {
                root: 'bg-accent-bg-color hover:bg-accent-bg-color active:bg-accent-bg-color/80',
                title: 'text-accent-fg-color',
                icon: 'text-accent-fg-color opacity-100',
            },
        },
        destructive: {true: {title: 'text-destructive-color', icon: 'text-destructive-color opacity-100'}},
        disabled: {true: {root: 'opacity-[var(--disabled-opacity)] hover:bg-transparent active:bg-transparent'}},
    },
});

export const statusPage = tv({
    slots: {
        root: 'flex-1 justify-center self-stretch px-3',
        clamp: 'w-full max-w-[400px] items-center self-center',
        icon: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        labels: 'gap-3 self-stretch',
        title: 'text-center font-extrabold text-window-fg-color',
        description: 'text-center text-[13.5px] text-window-fg-color opacity-[var(--dim-opacity)]',
    },
    variants: {
        compact: {
            true: {root: 'pb-6 pt-0', clamp: 'gap-6', title: 'text-[19px]'},
            false: {root: 'py-9', clamp: 'gap-9', title: 'text-[25px]'},
        },
    },
});

export const preferencesGroup = tv({
    slots: {
        root: 'flex-col gap-1.5',
        header: 'flex-row items-center gap-2 px-3',
        labels: 'min-w-0 flex-1 flex-col',
        title: 'text-[13px] font-bold text-window-fg-color',
        description: 'px-3 text-[13px] text-window-fg-color opacity-[var(--dim-opacity)]',
        list: 'overflow-hidden rounded-xl bg-card-bg-color text-card-fg-color [&>*:not(:last-child)]:border-b [&>*:not(:last-child)]:border-card-shade-color',
    },
    variants: {
        separateRows: {
            true: {list: 'gap-2 bg-transparent overflow-visible rounded-none [&>*:not(:last-child)]:border-b-0'},
        },
    },
});

export const avatar = tv({
    slots: {root: 'items-center justify-center overflow-hidden', initials: 'font-bold text-accent-fg-color'},
    variants: {hasImage: {true: {root: 'bg-card-bg-color'}}},
});

export const windowTitle = tv({
    slots: {
        root: 'min-w-0 flex-col items-center justify-center',
        title: 'text-[15px] font-bold leading-tight text-window-fg-color',
        subtitle: 'text-[12px] leading-tight text-window-fg-color opacity-[var(--dim-opacity)]',
    },
});

export const searchBar = tv({
    slots: {
        root: '',
        field: 'h-10 flex-row items-center gap-2.5 rounded-[10px] border-2 bg-card-bg-color px-3',
        icon: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        input: 'h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] text-window-fg-color outline-none',
        filter: 'rounded-full bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)] px-2.5 py-1',
        filterLabel: 'text-[10.5px] text-window-fg-color',
    },
    variants: {focused: {true: {field: 'border-accent-bg-color'}, false: {field: 'border-border-color'}}},
});

export const columnViewRow = tv({
    slots: {
        root: 'group flex-row items-center gap-3.5 rounded-lg px-2.5 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)] data-[selected=true]:bg-[color-mix(in_srgb,var(--color-accent-bg-color)_25%,transparent)] md:px-3',
        select: 'w-5 items-center justify-center',
    },
    variants: {condensed: {true: {root: 'h-[46px] md:h-9'}, false: {root: 'h-[62px] md:h-[52px]'}}},
    defaultVariants: {condensed: false},
});

export const pathBar = tv({
    slots: {
        root: 'h-[34px] w-full flex-1 flex-row items-center rounded-[9px] bg-card-bg-color',
        scrollerWrap: 'min-w-0 flex-1',
        segment: 'flex-row items-center',
        separator: 'px-0.5 text-window-fg-color opacity-[var(--dim-opacity)]',
        button: 'm-[3px] h-[28px] min-w-2 flex-row items-center gap-1.5 rounded-[7px] px-2',
        label: 'text-[15px]',
        undershoot: 'pointer-events-none absolute bottom-0 top-0 w-6',
        menuButton:
            'h-[34px] w-[34px] shrink-0 items-center justify-center rounded-r-[9px] hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)]',
    },
    variants: {
        normal: {true: {segment: 'gap-0'}, false: {segment: 'gap-0'}},
        current: {
            true: {segment: 'min-w-0 flex-1', button: 'min-w-0 flex-1 justify-start', label: 'text-window-fg-color'},
            false: {
                button: 'hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)]',
                label: 'text-window-fg-color opacity-[var(--dim-opacity)]',
            },
        },
        side: {
            left: {
                undershoot:
                    'left-0 rounded-l-[9px] border-l border-border-color bg-gradient-to-r from-headerbar-shade-color to-transparent',
            },
            right: {
                undershoot:
                    'right-0 border-r border-border-color bg-gradient-to-l from-headerbar-shade-color to-transparent',
            },
        },
    },
});

export const locationEntry = tv({
    slots: {
        root: 'h-[34px] w-full flex-1 flex-row items-center gap-1 rounded-[9px] bg-card-bg-color pl-3 pr-0 outline-0 outline-transparent',
        input: 'h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] text-window-fg-color outline-none',
        action: 'h-[34px] w-[34px] shrink-0 items-center justify-center rounded-r-[9px] hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)]',
    },
    variants: {
        focused: {
            true: {root: 'outline outline-2 -outline-offset-2 outline-accent-bg-color'},
        },
    },
});

export const progressBar = tv({
    slots: {
        root: '',
        track: 'min-h-[8px] min-w-[150px] overflow-hidden rounded-[3px] bg-[color-mix(in_srgb,var(--color-window-fg-color)_15%,transparent)]',
        fill: 'min-h-[8px] h-full rounded-[3px]',
        label: 'mt-1.5 text-[11.5px]',
    },
    variants: {
        over: {
            true: {fill: 'bg-error-bg-color', label: 'text-error-color'},
            false: {fill: 'bg-accent-bg-color', label: 'text-window-fg-color opacity-[var(--dim-opacity)]'},
        },
    },
});

export const actionBar = tv({
    slots: {
        root: 'h-[76px] shrink-0 flex-row items-center justify-center gap-2 bg-headerbar-bg-color px-4 md:h-14',
        action: 'flex-1 flex-col items-center justify-center gap-1 rounded-[9px] hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_4%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_8%,transparent)] md:h-9 md:flex-none md:flex-row md:gap-2 md:px-3',
        icon: 'text-window-fg-color',
        label: 'text-[11.5px] font-semibold text-window-fg-color md:text-[13px]',
    },
    variants: {
        destructive: {
            true: {
                action: 'md:bg-[color-mix(in_srgb,var(--color-destructive-bg-color)_15%,transparent)]',
                icon: 'text-destructive-color',
                label: 'text-[11.5px] font-semibold text-destructive-color md:text-[13px]',
            },
            false: {action: 'md:bg-[color-mix(in_srgb,var(--color-window-fg-color)_10%,transparent)]'},
        },
    },
});

export const applicationWindow = tv({
    slots: {
        root: 'flex-1 bg-window-bg-color',
        content: 'min-h-0 flex-1 flex-col',
    },
});

export const clamp = tv({
    slots: {
        root: 'w-full self-center',
    },
});

export const spinner = tv({
    slots: {
        root: '',
    },
});

export const columnView = tv({
    slots: {
        root: 'min-h-0 flex-1 bg-window-bg-color pt-2.5',
        headerWrap: 'border-b border-border-color px-3.5',
        header: 'h-[30px] flex-row items-center gap-3.5 px-3',
        select: 'w-5 items-center justify-center',
        columnButton: 'flex-row items-center gap-[5px] rounded px-1 py-1',
        columnLabel:
            'text-[12.5px] font-medium text-window-fg-color opacity-[var(--dim-opacity)] data-[sorted=true]:text-window-fg-color',
        sortIcon: 'text-window-fg-color',
    },
});

export const image = tv({
    base: '',
});

export const gtkSwitch = tv({
    slots: {
        root: 'h-[26px] w-[50px] shrink-0 justify-center rounded-full p-[2px]',
        knob: 'size-[22px] rounded-full bg-white',
    },
    variants: {
        checked: {
            true: {root: 'bg-accent-bg-color', knob: 'self-end'},
            false: {
                root: 'bg-[color-mix(in_srgb,var(--color-window-fg-color)_25%,transparent)]',
                knob: 'self-start',
            },
        },
        disabled: {true: {root: 'opacity-[var(--disabled-opacity)]'}},
    },
});

export const overlaySplitView = tv({
    slots: {
        root: 'min-h-0 flex-1',
        collapsedContent: 'min-h-0 flex-1 flex-col',
        backdrop: 'absolute inset-0 bg-shade-color',
        overlaySidebar: 'absolute bottom-0 top-0 flex-col bg-sidebar-bg-color',
        inlineSidebar: 'shrink-0 flex-col bg-sidebar-bg-color',
        content: 'min-w-0 flex-1 flex-col',
    },
    variants: {
        collapsed: {
            true: {root: 'relative min-h-0 flex-1'},
        },
        atEnd: {
            true: {
                root: 'flex-row-reverse',
                overlaySidebar: 'right-0 border-l border-sidebar-border-color',
                inlineSidebar: 'border-l border-sidebar-border-color',
            },
            false: {
                root: 'flex-row',
                overlaySidebar: 'left-0 border-r border-sidebar-border-color',
                inlineSidebar: 'border-r border-sidebar-border-color',
            },
        },
    },
});

export const toolbarView = tv({
    slots: {
        root: 'min-h-0 flex-1 flex-col',
        topBar: 'shrink-0',
        content: 'min-h-0 flex-1',
        bottomBar: 'shrink-0 pb-safe-or-0',
    },
});

export const toolbarViewGtk = tv({
    slots: {
        root: 'min-h-0 flex-1 flex-col',
        content: 'min-h-0 flex-1',
        bottomBar: 'shrink-0 pb-safe-or-0',
    },
});

export const overlaySplitViewGtk = tv({
    slots: {
        root: 'min-h-0 flex-1 flex-col',
    },
});

export const compareSaveDialog = tv({
    slots: {
        root: 'w-full flex-row flex-wrap items-center justify-between gap-2',
        state: 'flex-row items-center gap-2',
        text: 'text-sm text-window-fg-color opacity-[var(--dim-opacity)]',
        saved: 'text-success-color',
        buttons: 'flex-row gap-2',
        revert: 'rounded-md px-3 py-2',
        revertLabel: 'text-sm text-window-fg-color opacity-[var(--dim-opacity)]',
        confirm: 'rounded-md px-3 py-2',
        confirmLabel: 'text-sm',
    },
    variants: {
        enabled: {
            true: {
                confirm: 'bg-accent-bg-color',
                revert: 'hover:bg-window-fg-color/[0.07]',
                confirmLabel: 'text-accent-fg-color',
            },
            false: {
                confirm: 'bg-window-fg-color/[0.1]',
                confirmLabel: 'text-window-fg-color opacity-[var(--dim-opacity)]',
            },
        },
    },
});

export const contextualHelper = tv({
    slots: {
        button: 'size-5 items-center justify-center rounded-full',
        icon: 'text-window-fg-color opacity-[var(--dim-opacity)]',
        popover: 'mt-1 gap-1 rounded-lg bg-card-bg-color p-3',
        title: 'text-[11.5px] font-bold text-window-fg-color',
        line: 'text-[11.5px] text-window-fg-color opacity-[var(--dim-opacity)]',
    },
});

export const toast = tv({
    slots: {
        host: 'w-full max-w-md gap-2',
        root: 'w-full flex-row items-center gap-3 rounded-[14px] bg-[#3d3d3d] px-4 py-[14px] shadow-lg',
        body: 'min-w-0 flex-1 gap-0.5',
        title: 'text-[14px] text-white',
        description: 'text-[13px] text-white/80',
        close: 'size-[30px] shrink-0 items-center justify-center rounded-full',
        closeIcon: 'text-white/80',
    },
});

export const transferIndicator = tv({
    slots: {
        trigger: 'h-[34px] flex-row items-center gap-3 rounded-[9px] bg-card-bg-color px-3',
        triggerBar: 'w-[72px]',
        triggerLabel: 'max-w-[180px] text-[13px] text-window-fg-color',
        list: 'gap-1 p-2',
        row: 'gap-1.5 rounded-[9px] px-2 py-2',
        rowTop: 'flex-row items-center gap-3',
        rowBody: 'min-w-0 flex-1 gap-0.5',
        rowName: 'text-[13px] text-window-fg-color',
        rowDetail: 'text-[12px] text-window-fg-color opacity-[var(--dim-opacity)]',
        rowActions: 'shrink-0 flex-row items-center',
        action: 'size-[30px] items-center justify-center rounded-full',
        actionIcon: 'text-window-fg-color',
        footer: 'flex-row justify-end px-2 pb-2',
        clear: 'h-[30px] items-center justify-center rounded-[9px] px-3',
        clearLabel: 'text-[13px] font-bold text-window-fg-color',
    },
});
