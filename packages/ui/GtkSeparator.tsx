import {cn} from '@plaatfm/ui/cn';
import GtkBox from '@plaatfm/ui/GtkBox';
import {separator} from '@plaatfm/ui/gtk';

export {separator};

export default function GtkSeparator({
    orientation = 'horizontal',
    spacer = false,
    className,
}: {
    orientation?: 'horizontal' | 'vertical';
    spacer?: boolean;
    className?: string;
}) {
    return <GtkBox accessibilityRole='none' className={cn(separator({orientation, spacer}), className)} />;
}
