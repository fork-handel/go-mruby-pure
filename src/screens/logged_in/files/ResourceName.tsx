import type {Resource} from '@plaatfm/core/client/rest/webdav';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/** ResourceName.vue: name, with the extension kept visible and a favourite star. */
export default function ResourceName({resource}: {resource: Resource}) {
    return (
        <GtkLabel numberOfLines={1} className=''>
            {resource.name}
            {resource.favorite ? <GtkImage name='star' size={12} className='ml-1' /> : null}
        </GtkLabel>
    );
}
