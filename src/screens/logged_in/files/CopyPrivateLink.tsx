import {useState} from 'react';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {showErrorMessage, showMessage} from '@plaatfm/core/store/messages_store';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Port of web-app-files/src/components/Shares/CopyPrivateLink.vue: copies
 * `resource.privateLink` to the clipboard. There's no dedicated clipboard
 * dependency in this repo (checked package.json and grepped src/actions) —
 * actions/files.ts's "copy-permanent-link" action already copies the same
 * link the same way, via the `navigator.clipboard` Web API, so this reuses
 * that approach rather than adding one. Kept as its own component (not
 * routed through the action catalogue) because the Vue source isn't either.
 */
export default function CopyPrivateLink({resource}: {resource: Resource}) {
    const [copied, setCopied] = useState(false);

    if (!resource.privateLink) return null;

    async function copyLink() {
        try {
            await navigator.clipboard?.writeText(resource.privateLink!);
            setCopied(true);
            setTimeout(() => setCopied(false), 550);
            showMessage({
                title: 'Permanent link copied',
                desc: 'The permanent link has been copied to your clipboard.',
            });
        } catch {
            showErrorMessage({title: 'Copy link failed'});
        }
    }

    return (
        <GtkBox className='flex-row items-center'>
            <GtkButton
                accessibilityRole='button'
                accessibilityLabel='Permanent link'
                onPress={copyLink}
                className='flex-row items-center gap-1 p-1'
            >
                <GtkImage name={copied ? 'check' : 'link'} />
                <GtkLabel className='ml-1'>Permanent link</GtkLabel>
            </GtkButton>
        </GtkBox>
    );
}
