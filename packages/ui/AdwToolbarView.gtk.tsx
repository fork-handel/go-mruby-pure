import type {ReactNode} from 'react';
import {cn} from '@plaatfm/ui/cn';
import GtkBox from '@plaatfm/ui/GtkBox';
import {toolbarViewGtk as toolbarView} from '@plaatfm/ui/gtk';

export {toolbarView};
/**
 * Each pane's bars belong to the shell's own ToolbarView (app.rb), so the top
 * bar is still rendered -- it is the bridge that publishes the bar -- and
 * draws nothing. The bottom bar is the page's own (the footer portal), so it
 * keeps its row.
 */
export default function AdwToolbarView({
    topBar,
    bottomBar,
    children,
    className,
}: {
    topBar?: ReactNode;
    bottomBar?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    const styles = toolbarView();
    return (
        <GtkBox className={cn(styles.root(), className)}>
            {topBar}
            <GtkBox className={styles.content()}>{children}</GtkBox>
            {bottomBar ? <GtkBox className={styles.bottomBar()}>{bottomBar}</GtkBox> : null}
        </GtkBox>
    );
}
