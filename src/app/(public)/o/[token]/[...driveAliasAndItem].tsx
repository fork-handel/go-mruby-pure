import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';

/**
 * `/o/:token` is the OCM link resolver. opencloud-web refuses it outright
 * (`resolvePublicLink.vue`: "Opening files from remote is disabled"), because
 * a link to a file on another server must not be opened from the anonymous
 * resolver. This app used to browse it like a public link; this matches the
 * reference instead.
 */
export default function OcmLink() {
    return (
        <AdwStatusPage
            icon='circle-slash'
            title='Opening files from remote is disabled'
            description='Open this share from the OpenCloud account that owns it.'
        />
    );
}
