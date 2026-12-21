import {useState} from 'react';
import CreateLinkModal from '@/components/logged_in/modals/CreateLinkModal';
import {LINK_TYPE_OPTIONS} from '@/components/logged_in/files/sidebar/links/CreateLinkFlow';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {navigateBack} from '@/utils/navigation';

import type {LinkType} from '@/api/rest/types';

/** Creates a link for every selected resource, then copies the first one. */
export default function CreateLink() {
    const {driveId, ids} = usePropsFromParams<{driveId: string; ids: string[]}>();
    const [selectedType, setSelectedType] = useState<string>('view');
    const [password, setPassword] = useState('');
    const [expiry, setExpiry] = useState('');
    const submit = useSubmit();
    const {request} = useExtensionBus();

    const create = async () => {
        const options = {
            type: selectedType as LinkType,
            password: password.trim() || undefined,
            expirationDateTime: expiry ? new Date(`${expiry}T00:00:00`).toISOString() : undefined,
            displayName: 'Unnamed link',
        };
        const last = (await submit(
            ids.map((id): [string, unknown[]] => ['file.create-link', [driveId, id, options]]),
            'Failed to create link',
        )) as {permission?: {link?: {webUrl?: string}}} | undefined;
        const url = last?.permission?.link?.webUrl;
        if (url && ids.length === 1) await request('file.copy-permanent-link', [url]);
    };

    return (
        <CreateLinkModal
            resourceCount={ids.length}
            availableLinkTypes={LINK_TYPE_OPTIONS}
            selectedType={selectedType}
            onSelectedTypeChange={setSelectedType}
            password={password}
            onPasswordChange={setPassword}
            expiry={expiry}
            onExpiryChange={setExpiry}
            onConfirm={() => void create()}
            onCancel={() => void navigateBack()}
        />
    );
}
