import {createContext, type ComponentType, type ReactNode} from 'react';

/**
 * Portal hosts render their content in the host's own subtree, so React
 * context from the portal's call site is lost (the 'popover' host lives in the
 * root layout, above the authenticated providers). The app supplies a wrapper
 * here that re-establishes the context its portalled content needs.
 */
export const PortalBridgeContext = createContext<ComponentType<{children: ReactNode}>>(({children}) => <>{children}</>);
