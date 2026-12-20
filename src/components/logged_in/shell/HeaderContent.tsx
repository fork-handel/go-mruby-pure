import AdwWindowTitle from '@/components/adw/AdwWindowTitle';
import AppTopBar from '@/components/logged_in/shell/AppTopBar';
import {useHeaderContent} from '@/hooks/header_content';

/**
 * What AppWrapper registers at the window header points. The content itself
 * comes from `header_content_store` (see that file for why it is published
 * rather than captured in the registration), so these components stay the
 * same across renders while still showing the live header.
 */
export function HeaderTitle() {
    const {resourceName, subtitle} = useHeaderContent();
    if (!resourceName) return null;
    return <AdwWindowTitle title={resourceName} subtitle={subtitle} titleTestID={resourceName} />;
}

export function HeaderTopBar() {
    const {tools, mainActions, menuActions} = useHeaderContent();
    return (
        <>
            {tools}
            <AppTopBar mainActions={mainActions} menuActions={menuActions} />
        </>
    );
}
