import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useState} from 'react';
import CreateShortcutModal, {type CreateShortcutValues} from '@/screens/logged_in/modals/CreateShortcutModal';
import {isValid, useFormState} from '@/hooks/form_state';
import {useFormRequest} from '@/hooks/form_request';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {joinPath} from '@plaatfm/core/utils/path';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {getShortcutUrl} from '@/utils/shortcut';
import {validateResourceName} from '@/utils/validation/resource';
import {observeResourcesByParentPath} from '@plaatfm/core/queries/servers/resource';
import {dedupeName} from '@plaatfm/core/upload/resolveConflicts';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

type Props = {driveId: string; path: string; resourceModels: ResourceModel[]};

function CreateShortcutInner({driveId, path, resourceModels}: Props) {
    const {values, errors, set, setErrors} = useFormState<CreateShortcutValues>({url: '', name: ''});
    const [nameEdited, setNameEdited] = useState(false);
    const request = useFormRequest();
    const siblingNames = resourceModels.map((model) => resourceModelToResource(model).name);

    // web CreateShortcutModal.suggestFilename: derive the name from the URL host unless the user edited it.
    const onChange: <K extends keyof CreateShortcutValues>(key: K, value: CreateShortcutValues[K]) => void = (
        key,
        value,
    ) => {
        set(key, value);
        if (key === 'name') return setNameEdited(true);
        if (nameEdited) return;
        const normalized = getShortcutUrl(value);
        const suggested = normalized ? new URL(normalized).host : '';
        set(
            'name',
            suggested && siblingNames.includes(`${suggested}.url`)
                ? dedupeName(`${suggested}.url`, new Set(siblingNames)).slice(0, -4)
                : suggested,
        );
    };

    async function submit() {
        const shortcutUrl = getShortcutUrl(values.url);
        const fileName = values.name.endsWith('.url') ? values.name : `${values.name}.url`;
        const next = {
            url: shortcutUrl ? undefined : 'Please enter a valid http or https URL',
            name: validateResourceName(
                fileName,
                siblingNames.map((n) => ({name: n})),
            ),
        };
        setErrors(next);
        if (!isValid(next)) return;
        await request.send(
            [
                [
                    'file.create-new-shortcut',
                    [
                        driveId,
                        joinPath(path, fileName),
                        `[InternetShortcut]\nURL=${shortcutUrl}\n`,
                        'application/internet-shortcut',
                    ],
                ],
            ],
            'Shortcut was created successfully',
        );
    }

    return (
        <CreateShortcutModal
            values={values}
            errors={errors}
            canSave={values.url.trim() !== '' && values.name.trim() !== ''}
            saving={request.saving}
            error={request.error}
            onChange={onChange}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}

const enhance = withObservables(
    ['driveId', 'path'],
    ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
        resourceModels: observeResourcesByParentPath(database, driveId, path),
    }),
);

const Enhanced = withDatabase(enhance(CreateShortcutInner));

export default function CreateShortcut() {
    const {driveId, path} = usePropsFromParams<{driveId: string; path: string}>();
    return <Enhanced driveId={driveId} path={path} />;
}
