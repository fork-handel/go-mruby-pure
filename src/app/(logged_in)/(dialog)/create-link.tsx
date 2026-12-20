import {useEffect, useState} from 'react';
import CreateLinkModal from '@/components/logged_in/modals/CreateLinkModal';
import {LINK_TYPE_OPTIONS, type LinkCreateOptions} from '@/extensions/files/components/sidebar/links/CreateLinkFlow';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@/store/dialogs_store';
import {navigateBack} from '@/utils/navigation';

import type {LinkType} from '@/api/rest/types';

export default function CreateLink() {
    const {resourceCount, dialogRequestId} = usePropsFromParams<{resourceCount?: number; dialogRequestId?: number}>();
    const [selectedType, setSelectedType] = useState<string>('view');
    const [password, setPassword] = useState('');
    const [expiry, setExpiry] = useState('');

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const settle = (value: LinkCreateOptions | null) => {
        settleDialogRoute(dialogRequestId, value);
        void navigateBack();
    };

    return (
        <CreateLinkModal
            resourceCount={resourceCount ?? 1}
            availableLinkTypes={LINK_TYPE_OPTIONS}
            selectedType={selectedType}
            onSelectedTypeChange={setSelectedType}
            password={password}
            onPasswordChange={setPassword}
            expiry={expiry}
            onExpiryChange={setExpiry}
            onConfirm={() =>
                settle({
                    type: selectedType as LinkType,
                    password: password.trim() || undefined,
                    expirationDateTime: expiry ? new Date(`${expiry}T00:00:00`).toISOString() : undefined,
                })
            }
            onCancel={() => settle(null)}
        />
    );
}
