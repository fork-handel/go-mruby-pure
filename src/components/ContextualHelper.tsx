import {PopoverPanel, useAnchor} from '@plaatfm/ui/Popover';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {contextualHelper} from '@plaatfm/ui/gtk';
import {cn} from '@plaatfm/ui/cn';

export {contextualHelper};

/**
 * `oc-contextual-helper`: the "?" beside a label that opens a short
 * explanation. `isEnabled` is the config option upstream gates it on, so a
 * caller that has it switched off renders nothing rather than branching.
 */
export default function ContextualHelper({
    title,
    text,
    isEnabled = true,
    className,
}: {
    title?: string;
    text: string[];
    isEnabled?: boolean;
    className?: string;
}) {
    const {ref, anchor, open, close} = useAnchor();
    const styles = contextualHelper();

    if (!isEnabled || !text.length) return null;

    return (
        <GtkBox className={cn(className)}>
            <GtkBox ref={ref} collapsable={false}>
                <GtkButton
                    accessibilityRole='button'
                    accessibilityLabel={anchor ? 'Hide help' : 'Show help'}
                    accessibilityState={{expanded: !!anchor}}
                    onPress={anchor ? close : open}
                    className={styles.button()}
                >
                    <GtkImage name='circle-question-mark' size={13} className={styles.icon()} />
                </GtkButton>
            </GtkBox>

            <PopoverPanel anchor={anchor} onClose={close} width={280} align='end'>
                <GtkBox className='gap-1 p-3'>
                    {title ? <GtkLabel className={styles.title()}>{title}</GtkLabel> : null}
                    {text.map((line) => (
                        <GtkLabel key={line} className={styles.line()}>
                            {line}
                        </GtkLabel>
                    ))}
                </GtkBox>
            </PopoverPanel>
        </GtkBox>
    );
}
