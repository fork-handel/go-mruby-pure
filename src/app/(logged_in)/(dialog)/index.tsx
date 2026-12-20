import {Redirect, useLocalSearchParams} from 'expo-router';
import {useEffect, useState} from 'react';
import {Platform} from 'react-native';
import AdwAlertDialog, {alertDialog} from '@/components/adw/AdwAlertDialog';
import GtkEntry from '@/components/adw/GtkEntry';
import {currentRequest, settle} from '@/store/dialogs_store';
import {navigateBack} from '@/utils/navigation';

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
        const {heading, body, responses, closeResponse, child: Child} = request.alert;
        return (
            <AdwAlertDialog
                heading={heading}
                body={body}
                responses={responses}
                closeResponse={closeResponse}
                onResponse={close}
            >
                {Child ? <Child /> : null}
            </AdwAlertDialog>
        );
    }

    return (
        <AdwAlertDialog
            heading={request.title}
            closeResponse='cancel'
            onResponse={(id) => {
                if (id === 'cancel') return close(null);
                close(request.input ? value.trim() || null : 'ok');
            }}
            responses={[
                {id: 'cancel', label: 'Cancel'},
                {
                    id: 'ok',
                    label: 'OK',
                    appearance: 'suggested',
                    enabled: !request.input || !!value.trim(),
                },
            ]}
        >
            {request.input ? (
                <GtkEntry
                    testID={request.title}
                    accessibilityLabel={request.title}
                    value={value}
                    onChangeText={setValue}
                    autoFocus
                    selectTextOnFocus
                    onSubmitEditing={() => close(value.trim() || null)}
                    returnKeyType='done'
                    className={alertDialog().entry()}
                />
            ) : null}
        </AdwAlertDialog>
    );
}
