import type {ReactNode} from 'react';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import {toolbar} from '@plaatfm/ui/gtk';
import {cn} from '@plaatfm/ui/cn';
import {actionBar} from '@plaatfm/ui/gtk';

export type GtkAction = {key: string; label: string; icon: IconName; destructive?: boolean; onPress?: () => void};

export {actionBar};

export default function GtkActionBar({
    actions = [],
    children,
    className,
}: {
    actions?: GtkAction[];
    children?: ReactNode;
    className?: string;
}) {
    const styles = actionBar();
    return (
        <GtkBox className={cn(styles.root(), className)}>
            {children}
            {actions.map((action) => {
                const actionStyles = actionBar({destructive: !!action.destructive});
                return (
                    <GtkButton
                        key={action.key}
                        accessibilityRole='button'
                        onPress={action.onPress}
                        className={actionStyles.action()}
                    >
                        <GtkImage name={action.icon} size={21} className={actionStyles.icon()} />
                        <GtkLabel className={actionStyles.label()}>{action.label}</GtkLabel>
                    </GtkButton>
                );
            })}
        </GtkBox>
    );
}
