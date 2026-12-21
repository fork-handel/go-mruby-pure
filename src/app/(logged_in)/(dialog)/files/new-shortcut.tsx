import {useEffect, useState} from 'react';
import CreateShortcutModal from '@/components/logged_in/modals/CreateShortcutModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {joinPath} from '@/utils/path';
import {navigateBack} from '@/utils/navigation';
import {getShortcutUrl} from '@/utils/shortcut';
import {validateResourceName} from '@/components/logged_in/files/modals/CreateFolderModal';
import {fetchSiblingNames, resolveDuplicate} from '@/actions/newFile';

export default function CreateShortcut() {
    const {driveId, path} = usePropsFromParams<{driveId: string; path: string}>();
    const submit = useSubmit();
    const [url, setUrl] = useState('');
    const [name, setName] = useState('');
    const [filenameEdited, setFilenameEdited] = useState(false);
    const [siblingNames, setSiblingNames] = useState<string[]>([]);

    useEffect(() => {
        let cancelled = false;
        fetchSiblingNames(driveId, path).then((names) => {
            if (!cancelled) setSiblingNames(names);
        });
        return () => {
            cancelled = true;
        };
    }, [driveId, path]);

    const shortcutUrl = getShortcutUrl(url);

    // web CreateShortcutModal.suggestFilename: derive the name from the URL
    // host (or a picked target) unless the user edited it manually.
    const suggestFilename = (suggested: string) => {
        if (filenameEdited) return;
        setName(
            suggested && siblingNames.includes(`${suggested}.url`)
                ? resolveDuplicate(suggested, 'url', new Set(siblingNames)).slice(0, -4)
                : suggested,
        );
    };

    const onInputUrlChange = (value: string) => {
        setUrl(value);
        const normalized = getShortcutUrl(value);
        suggestFilename(normalized ? new URL(normalized).host : '');
    };

    const onInputFilenameChange = (value: string) => {
        setFilenameEdited(true);
        setName(value);
    };

    const fileNameError = name
        ? validateResourceName(
              `${name}.url`,
              siblingNames.map((n) => ({name: n})),
          )
        : undefined;
    const urlError = url.trim() && !shortcutUrl ? 'Please enter a valid http or https URL' : undefined;

    const create = () => {
        const fileName = name.endsWith('.url') ? name : `${name}.url`;
        void submit(
            [
                [
                    'file.create-new-shortcut',
                    [
                        driveId,
                        joinPath(path, fileName),
                        `[InternetShortcut]\nURL=${shortcutUrl ?? ''}\n`,
                        'application/internet-shortcut',
                    ],
                ],
            ],
            'Failed to create shortcut',
            'Shortcut was created successfully',
        );
    };

    return (
        <CreateShortcutModal
            inputUrl={url}
            onInputUrlChange={onInputUrlChange}
            urlError={urlError}
            inputFilename={name}
            onInputFilenameChange={onInputFilenameChange}
            fileNameError={fileNameError}
            onPickResult={() => {}}
            confirmDisabled={!shortcutUrl || !name || !!fileNameError}
            onConfirm={create}
            onCancel={() => void navigateBack()}
        />
    );
}
