import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';

interface NoticeProps {
    title: string;
    description?: string;
}

/** A whole-page message: the launch was refused, or the document is closed. */
export function Notice({title, description}: NoticeProps) {
    return <AdwStatusPage title={title} description={description} />;
}
