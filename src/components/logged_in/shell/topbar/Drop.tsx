import type {ReactNode} from 'react';
import Popover from '@/components/Popover';

export default function Drop({
    label,
    toggle,
    toggleClassName,
    toggleTestID,
    children,
}: {
    label: string;
    toggle: ReactNode;
    /** Sizes the toggle button; omit for the 34px square an icon wants. */
    toggleClassName?: string;
    toggleTestID?: string;
    children: (close: () => void) => ReactNode;
}) {
    return (
        <Popover
            label={label}
            toggle={toggle}
            toggleClassName={toggleClassName}
            toggleTestID={toggleTestID}
            align='end'
            width={244}
        >
            {children}
        </Popover>
    );
}
