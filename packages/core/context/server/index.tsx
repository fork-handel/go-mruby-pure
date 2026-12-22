import React, {createContext, type ReactNode} from 'react';

type ServerContextType = {
    displayName: string;
    url: string;
};

type Props = {
    server: ServerContextType;
    children: ReactNode;
};

type WithServerUrlProps = {serverUrl: string};
type GetProps<C> = C extends React.ComponentType<infer P & WithServerUrlProps> ? P : never;

const ServerContext = createContext<ServerContextType>({displayName: '', url: ''});
const {Provider, Consumer} = ServerContext;

export default function ServerUrlProvider({server, children}: Props) {
    return <Provider value={server}>{children}</Provider>;
}

export function withServerUrl<C extends React.ComponentType<P>, P = GetProps<C>>(Component: C) {
    return function ServerUrlComponent(props: React.JSX.LibraryManagedAttributes<C, P>) {
        return <Consumer>{(server: ServerContextType) => <Component {...props} serverUrl={server.url} />}</Consumer>;
    };
}

export function useServerUrl(): string {
    const server = React.useContext(ServerContext);
    return server.url;
}

export function useServerDisplayName(): string {
    const server = React.useContext(ServerContext);
    return server.displayName;
}
