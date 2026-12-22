import {Redirect, useLocalSearchParams} from 'expo-router';
import {useEffect, useState} from 'react';
import {Platform} from 'react-native';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';
import {currentRequest, settle} from '@plaatfm/core/utils/dialogs_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function Dialog() {
    const [request] = useState(currentRequest);
    const [value, setValue] = useState(request?.initial ?? '');
    const params = useLocalSearchParams();

    useEffect(() => () => settle(request?.id, null), [request?.id]);

    useEffect(() => {
        if (Platform.OS !== 'web' || !request) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            settle(request.id, null);
            void navigateBack();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [request]);

    if (!request) return <Redirect href={{pathname: '/', params}} />;

    const close = (result: unknown) => {
        settle(request.id, result);
        void navigateBack();
    };

    if (request.alert) {
        const {heading, body, confirmLabel, destructive} = request.alert;
        return (
            <ConfirmDialog
                heading={heading}
                body={body}
                confirmLabel={confirmLabel}
                destructive={destructive}
                onSubmit={() => close('confirm')}
                onCancel={() => close(null)}
            />
        );
    }

    const submit = () => close(request.input ? value.trim() || null : 'ok');

    return (
        <FormDialog
            heading={request.title}
            canSave={!request.input || !!value.trim()}
            onSubmit={submit}
            onCancel={() => close(null)}
        >
            {request.input ? (
                <DialogFields onSubmit={submit}>
                    <DialogEntry
                        title={request.title}
                        testID={request.title}
                        value={value}
                        onChangeText={setValue}
                        autoFocus
                    />
                </DialogFields>
            ) : undefined}
        </FormDialog>
    );
}
