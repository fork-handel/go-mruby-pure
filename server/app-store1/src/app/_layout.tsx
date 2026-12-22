import { Slot } from 'expo-router';

/** Every app of this host is a route; each is served bare, the host app around it supplies the chrome. */
export default function Layout() {
  return <Slot />;
}
