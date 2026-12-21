import type {ReactNode} from 'react';
import GtkBox from '@plaatfm/ui/GtkBox';
import {cn} from '@plaatfm/ui/cn';
import {clamp} from '@plaatfm/ui/gtk';

/**
 * AdwClamp - constrains child width to a maximum size.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type AdwClampProps = {
    maximumSize?: number;
    tighteningThreshold?: number;
    children: ReactNode;
    className?: string;
};

export {clamp};
export default function AdwClamp({maximumSize = 600, children, className}: AdwClampProps) {
    return (
        <GtkBox className={cn(clamp().root(), className)} style={{maxWidth: maximumSize}}>
            {children}
        </GtkBox>
    );
}
