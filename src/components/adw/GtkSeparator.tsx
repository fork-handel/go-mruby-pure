import {cn} from '@/lib/cn';
import GtkBox from '@/components/adw/GtkBox';
import {separator} from '@/components/adw/gtk';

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
