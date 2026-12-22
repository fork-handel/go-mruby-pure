import type { ReactNode } from 'react';

import { Notice } from './Notice';
import type { Store } from './types';
import { useSession } from './useSession';

interface LaunchProps {
  children: (store: Store) => ReactNode;
}

/** An app opens only for a launch the host made: the app is given the session that launch left, or the page says why not. */
export function Launch({ children }: LaunchProps) {
  const { store, error } = useSession();

  if (error) return <Notice title='Not authorized' description={error} />;
  if (!store) return null;

  return <>{children(store)}</>;
}
