import {useState} from 'react';

import GtkImage from '@plaatfm/ui/GtkImage';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * web-app-files/src/components/SideBar/Shares/Links/CopyLink.vue: copies the
 * link URL and flips to a checkmark briefly. Same clipboard approach as
 * sidebar/WebDavDetails.tsx (no Clipboard module installed; works under
 * react-native-web).
 */
export default function CopyLink({webUrl}: {webUrl: string}) {
    const [copied, setCopied] = useState(false);

    function copy() {
        try {
            void navigator.clipboard?.writeText(webUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // no clipboard available on this platform, silently ignore
        }
    }

    return (
        <GtkButton onPress={copy} accessibilityLabel='Copy link to clipboard' className='p-1'>
            <GtkImage name={copied ? 'check' : 'copy'} className='' />
        </GtkButton>
    );
}
