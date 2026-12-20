import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

/**
 * Port of web-runtime/src/components/Account/AccountTable.vue — a simple
 * labelled-column header over a list of rows.
 *
 * `<oc-table-*>` is an actual HTML `<table>`; RN has no table primitive, so
 * this renders the header as a flex row and leaves the rows to `children`
 * (each row is expected to lay itself out the same way — a flex row of cells).
 */
export type AccountTableField = string | {label: string; hidden?: boolean};

export default function AccountTable({
    fields,
    showHead = false,
    children,
}: {
    fields: AccountTableField[];
    showHead?: boolean;
    children: ReactNode;
}) {
    return (
        <GtkBox>
            <GtkBox className={`flex-row gap-2 border-b py-2 ${showHead ? '' : 'sr-only'}`}>
                {fields.map((field, index) => {
                    const label = typeof field === 'string' ? field : field.label;
                    const hidden = typeof field === 'string' ? false : field.hidden;
                    return (
                        <GtkLabel
                            key={label + index}
                            className={`flex-1 text-xs font-semibold uppercase ${hidden ? 'sr-only' : ''}`}
                        >
                            {label}
                        </GtkLabel>
                    );
                })}
            </GtkBox>
            <GtkBox>{children}</GtkBox>
        </GtkBox>
    );
}
