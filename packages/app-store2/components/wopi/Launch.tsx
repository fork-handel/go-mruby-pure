import { createContext, type ReactNode, useContext } from "react";

import { Notice } from "./Notice";
import type { Store } from "@/types/wopi";
import { useSession } from "@/hooks/wopi/useSession";

const StoreContext = createContext<Store | null>(null);

interface LaunchProps {
  children: (store: Store) => ReactNode;
}

/** An app opens only for a launch the host made: the app is given the session that launch left, or the page says why not. */
export function Launch({ children }: LaunchProps) {
  const { store, error } = useSession();

  if (error) return <Notice title="Not authorized" description={error} />;
  if (!store) return null;

  return (
    <StoreContext.Provider value={store}>
      {children(store)}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore outside Launch");
  return store;
}
