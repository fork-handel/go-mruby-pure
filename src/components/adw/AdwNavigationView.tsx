import type {ReactNode} from 'react';
import AdwHeaderBar from '@/components/adw/AdwHeaderBar';
import AdwToolbarView from '@/components/adw/AdwToolbarView';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkScrolledWindow from '@/components/adw/GtkScrolledWindow';
import {cn} from '@/lib/cn';
import {navigationView} from '@/components/adw/gtk';

/**
 * AdwNavigationView - stack of navigation pages.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type AdwNavigationPage = {
    tag: string;
    /** The header bar's title widget, which the root's is more than a string. */
    title: ReactNode;
    content: ReactNode;
};

export type AdwNavigationViewProps = {
    /** Root first. An empty stack draws nothing. */
    stack: AdwNavigationPage[];
    onPop?: () => void;
    /** The header bar's end slot, which belongs to the pane, not the page. */
    end?: ReactNode;
    className?: string;
    headerClassName?: string;
};

export {navigationView};

export default function AdwNavigationView({stack, onPop, end, className, headerClassName}: AdwNavigationViewProps) {
    const page = stack[stack.length - 1];
    if (!page) return null;

    const styles = navigationView();

    return (
        <AdwToolbarView
            className={cn(styles.root(), className)}
            topBar={
                <AdwHeaderBar
                    accessibilityRole='header'
                    showBackButton={false}
                    className={cn(styles.header(), headerClassName)}
                    start={
                        stack.length > 1 ? (
                            <GtkButton
                                accessibilityRole='button'
                                accessibilityLabel='Back'
                                onPress={onPop}
                                className={styles.back()}
                            >
                                <GtkImage name='chevron-left' size={16} className={styles.backIcon()} />
                            </GtkButton>
                        ) : null
                    }
                    title={page.title}
                    end={end}
                />
            }
        >
            <GtkScrolledWindow key={page.tag} className={styles.body()} contentContainerStyle={{flexGrow: 1}}>
                {page.content}
            </GtkScrolledWindow>
        </AdwToolbarView>
    );
}
