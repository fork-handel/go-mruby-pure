import {APP_RUNTIME_FLOATING_ACTION} from '@plaatfm/extension-system/extension-points';
import {useWindowDimensions} from 'react-native';
import CustomComponentTarget from '@plaatfm/extension-system/CustomComponentTarget';

/** OpenCloud's `md` breakpoint — below it SidebarNav hides and the FAB floats. */
export const TABLET_BREAKPOINT = 960;

/**
 * AppFloatingActionButton.vue: on tablet and below, the app's primary action
 * floats bottom-right. This owns only the breakpoint -- what the slot renders
 * is the app's own business (files fills it with FilesFab).
 */
export default function AppFloatingActionButton() {
    const {width} = useWindowDimensions();
    if (width >= TABLET_BREAKPOINT) return null;
    return <CustomComponentTarget extensionPoint={APP_RUNTIME_FLOATING_ACTION} />;
}
