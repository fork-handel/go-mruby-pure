import {useEffect} from 'react';
import CreateLinkModal from '@/screens/logged_in/modals/CreateLinkModal';
import {LINK_TYPE_OPTIONS, type LinkCreateOptions} from '@/screens/logged_in/files/sidebar/links/CreateLinkFlow';
import {useLinkForm} from '@/hooks/link_form';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function CreateLink() {
    const {resourceCount, dialogRequestId} = usePropsFromParams<{resourceCount?: number; dialogRequestId?: number}>();
    const form = useLinkForm();

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const settle = (value: LinkCreateOptions | null) => {
        settleDialogRoute(dialogRequestId, value);
        void navigateBack();
    };

    return (
        <CreateLinkModal
            values={form.values}
            errors={form.errors}
            resourceCount={resourceCount ?? 1}
            availableLinkTypes={LINK_TYPE_OPTIONS}
            saving={false}
            error=''
            onChange={form.set}
            onSubmit={() => form.check() && settle(form.options())}
            onCancel={() => settle(null)}
        />
    );
}
