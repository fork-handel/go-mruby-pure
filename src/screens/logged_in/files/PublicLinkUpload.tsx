import {useEffect, useRef, useState} from 'react';
import {Platform} from 'react-native';

import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {linkAuthHeaders, listLink, putToLink} from '@/api/rest/public_link';

type Props = {
    serverUrl: string;
    token: string;
    password?: string;
};

/**
 * FilesDrop.vue: a public drop zone, no auth. Ports the file/success/error
 * states; drops the drag-and-drop `DropZone.vue` overlay (no DOM drag events
 * to hook on native) and folder upload (RN has no directory picker either).
 *
 * File picking: same trick as `ResourceUpload.tsx` — react-native-web renders
 * to a real DOM, so a hidden `<input type="file">` gets the native picker
 * with zero new deps. Native has no picker dependency installed, so it shows
 * a disabled button instead of guessing at one.
 *
 * Shared by the authenticated `/files/upload/:token` route and the anonymous
 * `/s/:token` resolver, so it takes the server URL instead of reading the
 * server context (which only exists inside the logged-in tree).
 */
export default function PublicLinkUpload({serverUrl, token, password}: Props) {
    const [data, setData] = useState<Awaited<ReturnType<typeof listLink>> | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error | undefined>(undefined);

    useEffect(() => {
        if (!token || !serverUrl) {
            setData(undefined);
            setError(undefined);
            setIsLoading(false);
            return;
        }
        let cancelled = false;
        setIsLoading(true);
        setError(undefined);
        listLink(serverUrl, 'public-link', token, '/', {password})
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((e: unknown) => {
                if (!cancelled) setError(e as Error);
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [token, serverUrl, password]);

    const [uploaded, setUploaded] = useState(0);
    const [failed, setFailed] = useState(0);
    const inputRef = useRef<HTMLInputElement | null>(null);

    async function uploadFiles(files: File[]) {
        for (const file of files) {
            try {
                await putToLink(
                    serverUrl,
                    'public-link',
                    token,
                    `/${file.name}`,
                    file,
                    file.type || undefined,
                    linkAuthHeaders(password),
                );
                setUploaded((n) => n + 1);
            } catch {
                setFailed((n) => n + 1);
            }
        }
    }

    function triggerUpload() {
        if (Platform.OS !== 'web') return;
        if (!inputRef.current) {
            const input = document.createElement('input');
            input.type = 'file';
            input.multiple = true;
            input.style.display = 'none';
            input.onchange = () => {
                const files = input.files ? Array.from(input.files) : [];
                input.value = '';
                if (files.length) void uploadFiles(files);
            };
            document.body.appendChild(input);
            inputRef.current = input;
        }
        inputRef.current.click();
    }

    if (isLoading) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }

    if (error) {
        return (
            <AdwStatusPage
                icon='triangle-alert'
                title='An error occurred while loading the public link'
                description={error.message}
            />
        );
    }

    const owner = data?.self?.owner?.displayName;

    return (
        <GtkBox className='flex-1 items-center justify-center p-8'>
            {uploaded > 0 || failed > 0 ? (
                <GtkBox className='items-center'>
                    <GtkLabel className=''>
                        {uploaded} file{uploaded === 1 ? '' : 's'} uploaded
                    </GtkLabel>
                    {failed > 0 ? (
                        <GtkLabel className='mt-2'>
                            {failed} file{failed === 1 ? '' : 's'} failed to upload
                        </GtkLabel>
                    ) : null}
                    <GtkButton
                        className='mt-8 px-6 py-3'
                        onPress={() => {
                            setUploaded(0);
                            setFailed(0);
                        }}
                    >
                        <GtkLabel className=''>Upload more files</GtkLabel>
                    </GtkButton>
                </GtkBox>
            ) : (
                <GtkBox className='items-center'>
                    <GtkLabel className='text-center'>{owner ? `Upload files to ${owner}` : 'Upload files'}</GtkLabel>
                    <GtkLabel className='mt-2 max-w-md text-center'>
                        Drop files here to upload or select files below.
                    </GtkLabel>
                    <GtkButton disabled={Platform.OS !== 'web'} className='mt-8 px-6 py-3' onPress={triggerUpload}>
                        <GtkLabel className=''>Select files</GtkLabel>
                    </GtkButton>
                </GtkBox>
            )}
        </GtkBox>
    );
}
