import { type ReactNode, useEffect, useRef, useState } from 'react';
import { fetchStore, theme, Wopi, type Hooks, type Store } from './session';

/** What an app is given: the session and the text of its status. */
export type Session = { wopi: Wopi; status: string };

/**
 * One launch of an app: loads the session the launch made, runs the WOPI client over it and draws the bar every
 * app has (name, status, the app's own buttons, Close). The app is the body and says how to read and write the file.
 */
export function Frame({
  buttons,
  children,
  hooks,
  onStore,
}: {
  buttons?: (wopi: Wopi) => ReactNode;
  children: ReactNode;
  hooks: (set: { status: (s: string) => void; readOnly: () => void }) => Omit<Hooks, 'setStatus' | 'readOnly' | 'ended'>;
  onStore: (store: Store) => void;
}) {
  const [store, setStore] = useState<Store>();
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [ended, setEnded] = useState(false);
  const [, rerender] = useState(0);
  const wopiRef = useRef<Wopi>();

  useEffect(() => {
    void fetchStore().then((s) => ('error' in s ? setError(s.error) : setStore(s)));
  }, []);

  useEffect(() => {
    if (!store) return;
    onStore(store);
    const wopi = new Wopi(store, {
      ...hooks({ status: setStatus, readOnly: () => rerender((n) => n + 1) }),
      setStatus,
      readOnly: () => rerender((n) => n + 1),
      ended: () => setEnded(true),
    });
    wopiRef.current = wopi;
    setStatus(wopi.status);
    const stop = wopi.start();
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  if (error) return <p style={{ margin: 24, color: '#eee' }}>{error}</p>;
  if (!store) return null;
  const { vars } = theme(store);
  const wopi = wopiRef.current;
  return (
    <div style={{ ...(vars as object), display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg)', color: 'var(--fg)', font: '14px system-ui, sans-serif' } as never}>
      {ended ? (
        <p style={{ margin: 'auto', opacity: 0.7 }}>Document closed</p>
      ) : (
        <>
          <header style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 12px', background: 'var(--bar)', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
            <b style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{store.breadcrumbName || store.fileName}</b>
            <span style={{ opacity: 0.7, marginRight: 8 }}>{status}</span>
            {wopi && buttons?.(wopi)}
            <Button onClick={() => wopi?.uiClose()}>Close</Button>
          </header>
          {children}
        </>
      )}
    </div>
  );
}

/** An app that has no file: it still opens only for a launch the host made, with the session that launch left. */
export function Gate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Store | { error: string }>();
  useEffect(() => void fetchStore().then(setState), []);
  if (!state) return null;
  if ('error' in state) return <p style={{ margin: 24, color: '#eee' }}>{state.error}</p>;
  return <>{children}</>;
}

export function Button({ children, onClick, primary }: { children: ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '4px 12px',
        borderRadius: 'var(--radius)',
        border: `1px solid ${primary ? 'transparent' : 'var(--border)'}`,
        background: primary ? 'var(--primary)' : 'var(--canvas)',
        color: primary ? '#fff' : 'inherit',
        cursor: 'pointer',
      }}>
      {children}
    </button>
  );
}
