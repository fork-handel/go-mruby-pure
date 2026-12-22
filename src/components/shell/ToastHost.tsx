import {useEffect, useState} from 'react';
import {removeMessage} from '@plaatfm/core/store/messages_store';
import {useMessages} from '@/hooks/messages';
import SnackBarStore from '@plaatfm/core/store/snackbar_store';
import GtkBox from '@plaatfm/ui/GtkBox';
import AdwToast from '@plaatfm/ui/AdwToast';
import {toast} from '@plaatfm/ui/gtk';

/**
 * Floating host for snackbars/toasts. Subscribes to the Mattermost-style
 * snackbar_store and also renders the legacy messages_store queue.
 */
export default function ToastHost() {
    const list = useMessages().slice(0, 5);
    const [snack, setSnack] = useState(SnackBarStore.getState());
    const styles = toast();

    useEffect(() => {
        const sub = SnackBarStore.observe().subscribe(setSnack);
        return () => sub.unsubscribe();
    }, []);

    const hasSnack = snack.visible && snack.config;

    if (!list.length && !hasSnack) return null;

    return (
        <GtkBox className={styles.host()}>
            {hasSnack ? (
                <AdwToast
                    title={snack.config?.customMessage ?? snack.config?.barType ?? ''}
                    description={snack.config?.customDescription}
                    onClose={() => SnackBarStore.dismiss()}
                />
            ) : null}
            {list.map((item) => (
                <AdwToast
                    key={item.id}
                    title={item.title}
                    description={item.desc}
                    onClose={() => removeMessage(item.id)}
                />
            ))}
        </GtkBox>
    );
}
