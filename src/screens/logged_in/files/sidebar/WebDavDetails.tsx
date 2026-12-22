import {useState} from 'react';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * web-pkg/src/components/SideBar/WebDavDetails.vue: two <dt>/<dd> rows (WebDAV
 * path, WebDAV URL) each with a copy button that flips to a checkmark for 1.5s.
 * Rows of the Properties group they are rendered into (see FileDetails.tsx),
 * so the value is the row's subtitle and the copy button its suffix.
 */
function CopyRow({label, value}: {label: string; value: string}) {
    const [copied, setCopied] = useState(false);

    function copy() {
        // react-native has no Clipboard module installed; this works under
        // react-native-web (the only target with a real DOM `navigator`).
        try {
            void navigator.clipboard?.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // no clipboard available on this platform, silently ignore
        }
    }

    return (
        <AdwActionRow
            title={label}
            subtitle={value}
            suffix={
                <GtkButton onPress={copy} accessibilityLabel={`Copy ${label}`} className='p-1'>
                    <GtkImage name={copied ? 'check' : 'copy'} className='' />
                </GtkButton>
            }
        />
    );
}

export default function WebDavDetails({webDavPath, webDavUrl}: {webDavPath: string; webDavUrl: string}) {
    return (
        <>
            <CopyRow label='WebDAV path' value={webDavPath} />
            <CopyRow label='WebDAV URL' value={webDavUrl} />
        </>
    );
}
