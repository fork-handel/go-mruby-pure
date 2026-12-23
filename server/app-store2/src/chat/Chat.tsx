import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import { MatrixProvider, MatrixUiProvider } from 'react-native-matrix';
import type { RoomSummary, SessionCredentials } from 'react-native-matrix';

import type { Store } from '../wopi';
import { Notice } from '../wopi';
import { adapters } from './adapters';
import { ConversationScreen } from './ConversationScreen';
import { login } from './login';
import { RoomsScreen } from './RoomsScreen';
import { StartScreen } from './StartScreen';
import { chatTheme } from './theme';

/** Chat: the Matrix conversations of the launch's user, from the start screen to the room. */
export function Chat({ store }: { store: Store }) {
  const dark = useColorScheme() === 'dark';
  const [credentials, setCredentials] = useState<SessionCredentials>();
  const [error, setError] = useState('');
  // Undefined until the user has chosen; then whether the session starts encrypted.
  const [encrypted, setEncrypted] = useState<boolean>();
  const [room, setRoom] = useState<RoomSummary | null>(null);

  useEffect(() => {
    login(store.token).then(setCredentials).catch((e: Error) => setError(e.message));
  }, [store.token]);

  if (error) return <Notice title='Chat is unavailable' description={error} />;
  if (!credentials) return <AdwStatusPage title='Signing in…'><AdwSpinner /></AdwStatusPage>;
  if (encrypted === undefined) return <StartScreen userId={credentials.userId} onStart={setEncrypted} />;

  return (
    <MatrixUiProvider theme={chatTheme(dark)} locale={navigator.language}>
      <MatrixProvider
        credentials={credentials}
        adapters={adapters}
        crypto={encrypted ? { enabled: true } : undefined}
        fallback={<AdwStatusPage title='Syncing…'><AdwSpinner /></AdwStatusPage>}
        onError={(e) => console.warn('[matrix]', e.message)}
      >
        {room ? <ConversationScreen room={room} onBack={() => setRoom(null)} /> : <RoomsScreen onSelectRoom={setRoom} onSignOut={() => setEncrypted(undefined)} />}
      </MatrixProvider>
    </MatrixUiProvider>
  );
}
