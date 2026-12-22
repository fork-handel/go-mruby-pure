import CreateLinkModal from '@/screens/logged_in/modals/CreateLinkModal';
import {LINK_TYPE_OPTIONS} from '@/screens/logged_in/files/sidebar/links/CreateLinkFlow';
import {useFormRequest} from '@/hooks/form_request';
import {useLinkForm} from '@/hooks/link_form';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useExtensionBus} from '@plaatfm/extension-system/bus';
import {navigateBack} from '@plaatfm/core/utils/navigation';

/** Creates a link for every selected resource, then copies the first one. */
export default function CreateLink() {
    const {driveId, ids} = usePropsFromParams<{driveId: string; ids: string[]}>();
    const form = useLinkForm();
    const request = useFormRequest();
    const {request: bus} = useExtensionBus();

    async function submit() {
        if (!form.check()) return;
        const options = {...form.options(), displayName: 'Unnamed link'};
        const last = (await request.send(
            ids.map((id): [string, unknown[]] => ['file.create-link', [driveId, id, options]]),
        )) as {permission?: {link?: {webUrl?: string}}} | undefined;
        const url = last?.permission?.link?.webUrl;
        if (url && ids.length === 1) await bus('file.copy-permanent-link', [url]);
    }

    return (
        <CreateLinkModal
            values={form.values}
            errors={form.errors}
            resourceCount={ids.length}
            availableLinkTypes={LINK_TYPE_OPTIONS}
            saving={request.saving}
            error={request.error}
            onChange={form.set}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}
