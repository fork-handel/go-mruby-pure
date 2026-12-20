import {useUploads} from '@/hooks/uploads';
import {dismissSettled} from '@/store/uploads_store';
import {retry} from '@/upload/queue';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import {PopoverPanel, useAnchor} from '@/components/Popover';
import GtkBox from '@/components/adw/GtkBox';
import GtkButton from '@/components/adw/GtkButton';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkProgressBar from '@/components/adw/GtkProgressBar';
import {transferIndicator} from '@/components/adw/gtk';

/**
 * Transfer indicator (Nautilus-style): a trigger showing overall progress that
 * opens a popover listing transfers. Adapted from the old linux app's
 * TransferIndicator/TransferRow to this app's simpler upload queue (no
 * pause/cancel, only retry on error).
 */
export default function UploadInfo() {
    const list = useUploads();
    const {ref, anchor, open, close} = useAnchor();
    const styles = transferIndicator();

    if (!list.length) return null;

    const running = list.filter((u) => u.status === 'queued' || u.status === 'uploading');
    const errored = list.filter((u) => u.status === 'error');
    const isRunning = running.length > 0;
    const totalProgress = isRunning ? running.reduce((sum, u) => sum + u.progress, 0) / running.length : 1;
    const label = isRunning
        ? running.length === 1
            ? running[0].name
            : `${running.length} transfers`
        : errored.length
          ? 'Upload failed'
          : 'Upload completed';

    return (
        <GtkBox ref={ref} collapsable={false}>
            <GtkButton
                variant='plain'
                accessibilityRole='button'
                accessibilityLabel='Show file transfers'
                onPress={anchor ? close : open}
                className={styles.trigger()}
            >
                <GtkBox className={styles.triggerBar()}>
                    <GtkProgressBar fraction={totalProgress} />
                </GtkBox>
                <GtkLabel numberOfLines={1} className={styles.triggerLabel()}>
                    {label}
                </GtkLabel>
            </GtkButton>

            <PopoverPanel
                anchor={anchor}
                onClose={() => {
                    close();
                    if (!isRunning) dismissSettled();
                }}
                width={360}
                align='start'
            >
                <GtkBox className={styles.list()}>
                    {list.map((item) => {
                        const detail =
                            item.status === 'error'
                                ? (item.error ?? 'Failed')
                                : item.status === 'done'
                                  ? `${formatSize(item.size)} uploaded`
                                  : `${formatSize(item.size * item.progress)} of ${formatSize(item.size)}`;

                        return (
                            <GtkBox key={item.id} className={styles.row()}>
                                <GtkBox className={styles.rowTop()}>
                                    <GtkBox className={styles.rowBody()}>
                                        <GtkLabel numberOfLines={1} className={styles.rowName()}>
                                            {item.name}
                                        </GtkLabel>
                                        <GtkLabel numberOfLines={1} className={styles.rowDetail()}>
                                            {detail}
                                        </GtkLabel>
                                    </GtkBox>
                                    <GtkBox className={styles.rowActions()}>
                                        {item.status === 'error' ? (
                                            <GtkButton
                                                variant='plain'
                                                accessibilityRole='button'
                                                accessibilityLabel={`Retry ${item.name}`}
                                                onPress={() => retry(item.id)}
                                                className={styles.action()}
                                            >
                                                <GtkImage name='refresh-cw' size={16} className={styles.actionIcon()} />
                                            </GtkButton>
                                        ) : item.status === 'done' ? (
                                            <GtkImage name='check' size={16} className={styles.actionIcon()} />
                                        ) : null}
                                    </GtkBox>
                                </GtkBox>
                                {item.status === 'uploading' || item.status === 'queued' ? (
                                    <GtkProgressBar fraction={item.progress} />
                                ) : null}
                            </GtkBox>
                        );
                    })}
                </GtkBox>
            </PopoverPanel>
        </GtkBox>
    );
}
